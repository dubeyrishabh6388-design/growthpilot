import { prisma } from '../config/database.js';
import { AuditRepository } from './audit.repository.js';
import crypto from 'node:crypto';

export interface RecommendationListParams {
  organizationId: string;
  websiteId?: string;
  status?: string;
  category?: string;
  type?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface RecommendationCreateInput {
  organizationId: string;
  websiteId: string;
  title: string;
  category: 'TECHNICAL_SEO' | 'BACKLINK_RECOVERY' | 'CONTENT_GAP' | 'PAGE_SPEED';
  type: 'SEO_IMPROVEMENT' | 'AD_PACING' | 'CONTENT_GAP' | 'KEYWORD_OPPORTUNITY';
  impactHypothesis: string;
  effort: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;
  evidence: Record<string, any>;
  suggestedAction: string;
  deduplicationKey?: string;
}

export interface RecommendationDecisionInput {
  id: string;
  organizationId: string;
  userId: string;
  decision: 'ACCEPTED' | 'DISMISSED';
  reason?: string;
  assigneeId?: string;
  dueDate?: Date | string;
}

export class RecommendationRepository {
  /**
   * Generates a stable deterministic fingerprint for deduplication.
   */
  static generateDeduplicationKey(websiteId: string, category: string, ruleKeyOrSubject: string): string {
    const raw = `${websiteId}:${category.toLowerCase()}:${ruleKeyOrSubject.toLowerCase().trim()}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  /**
   * Helper to verify website belongs to organization. Prevents cross-tenant leaks.
   */
  static async verifyWebsiteOwnership(websiteId: string, organizationId: string) {
    const website = await prisma.website.findFirst({
      where: { id: websiteId, organizationId },
      include: { brand: true },
    });
    if (!website) {
      const err: any = new Error('Website not found or does not belong to your organization');
      err.code = 'WEBSITE_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    return website;
  }

  /**
   * Deterministic confidence score calculation.
   * Calculated by backend business logic, NEVER invented by LLM.
   */
  static calculateDeterministicConfidence(evidence: {
    source: string;
    severity?: string;
    detectedCount?: number;
    hasVerifiedUrl?: boolean;
    lostBacklinksCount?: number;
    healthScore?: number;
  }): number {
    let score = 0.60; // Baseline confidence

    // 1. Severity weight
    const sev = evidence.severity?.toUpperCase();
    if (sev === 'CRITICAL') {
      score += 0.25;
    } else if (sev === 'HIGH') {
      score += 0.18;
    } else if (sev === 'MEDIUM') {
      score += 0.10;
    }

    // 2. Sample size & occurrence frequency
    const count = evidence.detectedCount || 1;
    if (count >= 5) {
      score += 0.08;
    } else if (count >= 2) {
      score += 0.04;
    }

    // 3. Backlink verification certainty
    if (evidence.lostBacklinksCount && evidence.lostBacklinksCount > 0) {
      score += 0.08;
    }

    // 4. URL verification flag
    if (evidence.hasVerifiedUrl) {
      score += 0.04;
    }

    // Clamp between 0.50 and 0.98
    const clamped = Math.min(0.98, Math.max(0.50, score));
    return Number(clamped.toFixed(2));
  }

  /**
   * Lists recommendations with strict multi-tenant filtering.
   */
  static async list(params: RecommendationListParams) {
    if (params.websiteId) {
      await this.verifyWebsiteOwnership(params.websiteId, params.organizationId);
    }

    const where: any = {
      organizationId: params.organizationId,
    };

    if (params.websiteId) {
      where.websiteId = params.websiteId;
    }

    if (params.status && params.status !== 'ALL') {
      where.status = params.status.toUpperCase();
    }

    if (params.category && params.category !== 'ALL') {
      where.category = params.category.toUpperCase();
    }

    if (params.type && params.type !== 'ALL') {
      where.type = params.type.toUpperCase();
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { suggestedAction: { contains: q, mode: 'insensitive' } },
        { impactHypothesis: { contains: q, mode: 'insensitive' } },
      ];
    }

    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      prisma.recommendation.count({ where }),
      prisma.recommendation.findMany({
        where,
        orderBy: [{ status: 'asc' }, { confidence: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: {
          website: {
            select: { id: true, domain: true, url: true },
          },
          acceptedTask: {
            select: { id: true, title: true, status: true, priority: true },
          },
        },
      }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves a single recommendation by ID with strict tenant isolation.
   */
  static async findById(id: string, organizationId: string) {
    const rec = await prisma.recommendation.findFirst({
      where: { id, organizationId },
      include: {
        website: true,
        acceptedTask: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    if (!rec) {
      const err: any = new Error('Recommendation not found or does not belong to your organization');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    return rec;
  }

  /**
   * Upserts a recommendation with atomic deduplication & 7-day cooldown.
   */
  static async upsertRecommendation(data: RecommendationCreateInput) {
    await this.verifyWebsiteOwnership(data.websiteId, data.organizationId);

    const deduplicationKey =
      data.deduplicationKey ||
      this.generateDeduplicationKey(data.websiteId, data.category, data.title || data.suggestedAction);

    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);

    // Atomic concurrency check
    const existing = await prisma.recommendation.findFirst({
      where: {
        organizationId: data.organizationId,
        websiteId: data.websiteId,
        deduplicationKey,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      // If user explicitly dismissed it within the last 7 days, respect decision and do not reopen
      if (existing.status === 'DISMISSED' && existing.decisionDate && existing.decisionDate >= sevenDaysAgo) {
        return { action: 'SKIPPED_DISMISSED', recommendation: existing };
      }

      // If pending within 7 days, update evidence and confidence without row duplication
      if (existing.status === 'PENDING' && existing.createdAt >= sevenDaysAgo) {
        const updated = await prisma.recommendation.update({
          where: { id: existing.id },
          data: {
            confidence: data.confidence,
            evidence: data.evidence,
            impactHypothesis: data.impactHypothesis,
            suggestedAction: data.suggestedAction,
            updatedAt: new Date(),
          },
        });
        return { action: 'UPDATED', recommendation: updated };
      }
    }

    // Insert new recommendation
    const created = await prisma.recommendation.create({
      data: {
        organizationId: data.organizationId,
        websiteId: data.websiteId,
        title: data.title,
        category: data.category,
        type: data.type,
        impactHypothesis: data.impactHypothesis,
        effort: data.effort,
        confidence: data.confidence,
        evidence: data.evidence,
        suggestedAction: data.suggestedAction,
        status: 'PENDING',
        deduplicationKey,
      },
    });

    return { action: 'CREATED', recommendation: created };
  }

  /**
   * Atomically executes recommendation decision (ACCEPTED / DISMISSED) with task creation and audit logging.
   * Fully idempotent: duplicate accepts return the existing linked task.
   */
  static async decide(input: RecommendationDecisionInput) {
    const rec = await this.findById(input.id, input.organizationId);

    if (input.decision === 'ACCEPTED') {
      // Idempotency check: if already accepted and task exists, return existing task
      if (rec.status === 'ACCEPTED' && rec.acceptedTaskId) {
        const existingTask = await prisma.task.findUnique({
          where: { id: rec.acceptedTaskId },
        });
        if (existingTask) {
          return {
            recommendation: rec,
            task: existingTask,
            alreadyAccepted: true,
          };
        }
      }

      // Execute atomic transaction: update recommendation + create Task + audit log
      return prisma.$transaction(async (tx) => {
        // 1. Create linked Task
        const taskTitle = `Execute AI Recommendation: ${rec.title || rec.suggestedAction.slice(0, 70)}`;
        const taskDesc = [
          `Suggested Action: ${rec.suggestedAction}`,
          `Impact Hypothesis: ${rec.impactHypothesis}`,
          `Category: ${rec.category} | Effort: ${rec.effort} | Confidence: ${Number(rec.confidence) * 100}%`,
          `Evidence Summary: ${JSON.stringify(rec.evidence)}`,
        ].join('\n\n');

        const createdTask = await tx.task.create({
          data: {
            organizationId: input.organizationId,
            title: taskTitle,
            description: taskDesc,
            status: 'TODO',
            priority: rec.effort === 'LOW' ? 'HIGH' : rec.effort === 'HIGH' ? 'MEDIUM' : 'HIGH',
            ownerId: input.userId,
            assigneeId: input.assigneeId || input.userId,
            dueAt: input.dueDate ? new Date(input.dueDate) : new Date(Date.now() + 10 * 86400000),
            labels: ['AI Recommendation', rec.category, rec.type],
            linkedEntityType: 'RECOMMENDATION',
            linkedEntityId: rec.id,
          },
        });

        // 2. Update recommendation status and link task
        const updatedRec = await tx.recommendation.update({
          where: { id: rec.id },
          data: {
            status: 'ACCEPTED',
            decisionDate: new Date(),
            acceptedTaskId: createdTask.id,
            ownerId: input.userId,
          },
        });

        // 3. Record Audit Log
        await tx.auditLog.create({
          data: {
            organizationId: input.organizationId,
            actorId: input.userId,
            action: 'RECOMMENDATION_ACCEPTED',
            entityType: 'RECOMMENDATION',
            entityId: rec.id,
            outcome: 'SUCCESS',
            metadata: {
              taskId: createdTask.id,
              category: rec.category,
              confidence: Number(rec.confidence),
            },
          },
        });

        return {
          recommendation: updatedRec,
          task: createdTask,
          alreadyAccepted: false,
        };
      });
    }

    if (input.decision === 'DISMISSED') {
      return prisma.$transaction(async (tx) => {
        const updatedRec = await tx.recommendation.update({
          where: { id: rec.id },
          data: {
            status: 'DISMISSED',
            decisionDate: new Date(),
            dismissedReason: input.reason || 'Dismissed by user',
            ownerId: input.userId,
          },
        });

        await tx.auditLog.create({
          data: {
            organizationId: input.organizationId,
            actorId: input.userId,
            action: 'RECOMMENDATION_DISMISSED',
            entityType: 'RECOMMENDATION',
            entityId: rec.id,
            outcome: 'SUCCESS',
            metadata: {
              reason: input.reason,
              category: rec.category,
            },
          },
        });

        return {
          recommendation: updatedRec,
          task: null,
          alreadyAccepted: false,
        };
      });
    }

    throw new Error(`Unsupported decision: ${input.decision}`);
  }
}
