import { Worker, Job } from 'bullmq';
import { createWorkerConnection } from '../config/redis.js';
import { COMPETITOR_QUEUE_NAME, CompetitorAnalysisJobPayload } from '../queues/competitor.queue.js';
import { CompetitorRepository } from '../repositories/competitor.repository.js';
import { DataForSeoLabsAdapter } from '../services/dataforseo-labs.adapter.js';
import { CompetitorGapService } from '../services/competitor-gap.service.js';
import { prisma } from '../config/database.js';

export async function processCompetitorJob(job: Job<CompetitorAnalysisJobPayload>) {
  const { analysisRunId, organizationId, websiteId, competitorDomainId, analysisType, allowSyntheticFixtures } = job.data;

  console.log(`[CompetitorWorker] Starting ${analysisType} analysis for competitor ${competitorDomainId} (Job: ${job.id})...`);

  // 1. Verify tenant context
  const website = await CompetitorRepository.verifyWebsiteOwnership(websiteId, organizationId);
  const competitor = await CompetitorRepository.getCompetitorById(competitorDomainId, websiteId, organizationId);

  if (!competitor) {
    throw new Error(`Competitor ${competitorDomainId} not found for website ${websiteId}`);
  }

  // 2. Mark analysis run as RUNNING
  await CompetitorRepository.updateAnalysisRun(analysisRunId, {
    status: 'RUNNING',
    startedAt: new Date(),
  });

  const adapter = new DataForSeoLabsAdapter();
  let totalCost = 0;
  let totalRequests = 0;
  let keywordsDiscovered = 0;
  let contentPagesAudited = 0;
  let backlinkGapsFound = 0;
  let opportunitiesGenerated = 0;

  try {
    // 3. Keyword Gap Analysis (if FULL or KEYWORD_GAP)
    if (analysisType === 'FULL' || analysisType === 'KEYWORD_GAP') {
      const intersectionRes = await adapter.getDomainIntersection(
        website.domain,
        competitor.domain,
        { limit: 100, allowSyntheticFixtures }
      );

      if (intersectionRes.success && intersectionRes.items.length > 0) {
        totalCost += intersectionRes.cost || 0;
        totalRequests += intersectionRes.requestCount || 1;

        const rankingsToSave = intersectionRes.items.map((item) => {
          const gapCategory = CompetitorGapService.categorizeKeywordGap(item.userRank, item.competitorRank);
          return {
            keyword: item.keyword,
            searchIntent: item.searchIntent,
            searchVolume: item.searchVolume,
            keywordDifficulty: item.keywordDifficulty,
            cpc: item.cpc,
            competitorRank: item.competitorRank,
            competitorUrl: item.competitorUrl,
            userRank: item.userRank,
            userUrl: item.userUrl,
            gapCategory,
            dataSource: item.dataSource,
          };
        });

        await CompetitorRepository.saveKeywordRankings(competitorDomainId, rankingsToSave);
        keywordsDiscovered = rankingsToSave.length;

        // Generate opportunities for high-value disparities
        for (const ranking of rankingsToSave) {
          const scoring = CompetitorGapService.calculateOpportunityScore({
            gapCategory: ranking.gapCategory as any,
            userRank: ranking.userRank,
            competitorRank: ranking.competitorRank,
            searchVolume: ranking.searchVolume,
            keywordDifficulty: ranking.keywordDifficulty,
          });

          // Focus on high and medium value opportunities
          if (scoring.opportunityScore >= 0.50) {
            const narrative = await CompetitorGapService.generateStrategicNarrative({
              keyword: ranking.keyword,
              gapCategory: ranking.gapCategory as any,
              userRank: ranking.userRank,
              competitorRank: ranking.competitorRank,
              competitorDomain: competitor.domain,
              searchVolume: ranking.searchVolume,
              keywordDifficulty: ranking.keywordDifficulty,
              opportunityScore: scoring.opportunityScore,
            });

            await CompetitorRepository.saveOpportunity({
              organizationId,
              websiteId,
              competitorDomainId,
              type: ranking.gapCategory === 'MISSING_KEYWORD' ? 'KEYWORD_GAP' : 'CONTENT_DEFICIT',
              title: `Target "${ranking.keyword}" to counter ${competitor.domain}`,
              description: narrative.impactHypothesis,
              priority: scoring.priority,
              opportunityScore: scoring.opportunityScore,
              confidence: scoring.confidence,
              formulaVersion: scoring.formulaVersion,
              scoringInputs: scoring.scoringInputs,
              evidence: {
                keyword: ranking.keyword,
                gapCategory: ranking.gapCategory,
                competitorRank: ranking.competitorRank,
                userRank: ranking.userRank,
                searchVolume: ranking.searchVolume,
                keywordDifficulty: ranking.keywordDifficulty,
                competitorUrl: ranking.competitorUrl,
              },
              suggestedAction: narrative.suggestedAction,
            });

            opportunitiesGenerated++;
          }
        }
      } else if (!intersectionRes.success && !allowSyntheticFixtures && !adapter.isConfigured()) {
        console.warn(`[CompetitorWorker] DataForSEO credentials missing: ${intersectionRes.message}`);
      }
    }

    // 4. Content Gap Analysis (if FULL or CONTENT_GAP)
    if (analysisType === 'FULL' || analysisType === 'CONTENT_GAP') {
      // Find top competitor URL to audit
      const topRanking = await prisma.competitorKeywordRanking.findFirst({
        where: {
          competitorDomainId,
          competitorUrl: { not: null },
        },
        orderBy: { searchVolume: 'desc' },
      });

      if (topRanking && topRanking.competitorUrl) {
        const audit = await CompetitorGapService.auditPageContent(topRanking.competitorUrl);

        let userAudit: any = null;
        if (topRanking.userUrl) {
          userAudit = await CompetitorGapService.auditPageContent(topRanking.userUrl);
        }

        await CompetitorRepository.saveContentAudit({
          competitorDomainId,
          keyword: topRanking.keyword,
          competitorUrl: topRanking.competitorUrl,
          userUrl: topRanking.userUrl,
          crawlStatus: audit.crawlStatus,
          failureReason: audit.failureReason,
          competitorTitle: audit.title,
          competitorMetaDesc: audit.metaDesc,
          competitorWordCount: audit.wordCount,
          competitorH1Count: audit.h1Count,
          competitorH2Count: audit.h2Count,
          competitorSchemaTypes: audit.schemaTypes,
          competitorInternalLinks: audit.internalLinks,
          competitorExternalLinks: audit.externalLinks,
          userTitle: userAudit?.title,
          userMetaDesc: userAudit?.metaDesc,
          userWordCount: userAudit?.wordCount,
          userH1Count: userAudit?.h1Count,
          userH2Count: userAudit?.h2Count,
          userSchemaTypes: userAudit?.schemaTypes || [],
          userInternalLinks: userAudit?.internalLinks,
          userExternalLinks: userAudit?.externalLinks,
          comparisonSummary: {
            wordCountDelta: (userAudit?.wordCount || 0) - audit.wordCount,
            hasUserMeta: Boolean(userAudit?.metaDesc),
            hasCompetitorMeta: Boolean(audit.metaDesc),
            schemaOverlap: audit.schemaTypes.filter((s) => userAudit?.schemaTypes?.includes(s)),
          },
        });

        contentPagesAudited++;
      }
    }

    // 5. Backlink Gap Analysis (if FULL or BACKLINK_GAP)
    if (analysisType === 'FULL' || analysisType === 'BACKLINK_GAP') {
      const backlinkRes = await adapter.getBacklinkDomainIntersection(
        website.domain,
        competitor.domain,
        { limit: 50, allowSyntheticFixtures }
      );

      if (backlinkRes.success && backlinkRes.items.length > 0) {
        totalCost += backlinkRes.cost || 0;
        totalRequests += backlinkRes.requestCount || 1;

        await CompetitorRepository.saveBacklinkGaps(competitorDomainId, backlinkRes.items);
        backlinkGapsFound = backlinkRes.items.length;

        // Create outreach opportunity for top authority backlink gap
        const topBacklinkGap = backlinkRes.items[0];
        if (topBacklinkGap && (topBacklinkGap.domainAuthority || 0) >= 40) {
          await CompetitorRepository.saveOpportunity({
            organizationId,
            websiteId,
            competitorDomainId,
            type: 'BACKLINK_INTERSECT',
            title: `Acquire backlink from ${topBacklinkGap.referringDomain}`,
            description: `${topBacklinkGap.referringDomain} (DA: ${topBacklinkGap.domainAuthority ?? 'N/A'}) links to ${competitor.domain} with ${topBacklinkGap.competitorLinksCount} link(s), but does not link to your site. High-value outreach prospect.`,
            priority: 'HIGH',
            opportunityScore: 0.78,
            confidence: 0.90,
            formulaVersion: 'v1.0',
            scoringInputs: {
              referringDomain: topBacklinkGap.referringDomain,
              domainAuthority: topBacklinkGap.domainAuthority,
              competitorLinksCount: topBacklinkGap.competitorLinksCount,
            },
            evidence: {
              referringDomain: topBacklinkGap.referringDomain,
              domainAuthority: topBacklinkGap.domainAuthority,
              competitorDomain: competitor.domain,
            },
            suggestedAction: `1. Identify the editor or content manager at ${topBacklinkGap.referringDomain}. 2. Pitch resource addition or broken link replacement citing your existing authority guide. 3. Add to outreach campaign pipeline.`,
          });
          opportunitiesGenerated++;
        }
      }
    }

    // 6. Update competitor domain lastAnalyzedAt timestamp
    await prisma.competitorDomain.update({
      where: { id: competitorDomainId },
      data: { lastAnalyzedAt: new Date() },
    });

    // 7. Complete the analysis run
    await CompetitorRepository.updateAnalysisRun(analysisRunId, {
      status: 'COMPLETED',
      completedAt: new Date(),
      providerCost: totalCost,
      providerRequestCount: totalRequests,
      metricsSummary: {
        keywordsDiscovered,
        contentPagesAudited,
        backlinkGapsFound,
        opportunitiesGenerated,
      },
    });

    console.log(
      `[CompetitorWorker] Analysis ${analysisRunId} completed successfully. Keywords: ${keywordsDiscovered}, Content: ${contentPagesAudited}, Backlinks: ${backlinkGapsFound}, Opps: ${opportunitiesGenerated}`
    );

    return {
      success: true,
      keywordsDiscovered,
      contentPagesAudited,
      backlinkGapsFound,
      opportunitiesGenerated,
    };
  } catch (err: any) {
    console.error(`[CompetitorWorker] Analysis ${analysisRunId} failed:`, err);
    await CompetitorRepository.updateAnalysisRun(analysisRunId, {
      status: 'FAILED',
      completedAt: new Date(),
      failureReason: err.message || 'Analysis failed due to unexpected error',
      providerCost: totalCost,
      providerRequestCount: totalRequests,
    });
    throw err;
  }
}

/**
 * Creates and starts the BullMQ Competitor Worker.
 */
export function createCompetitorWorker(): Worker {
  const worker = new Worker(
    COMPETITOR_QUEUE_NAME,
    async (job: Job<CompetitorAnalysisJobPayload>) => {
      return processCompetitorJob(job);
    },
    {
      connection: createWorkerConnection(),
      concurrency: 1, // Bounded to 1 to protect external rate limits & crawler socket capacity
    }
  );

  worker.on('failed', (job, err) => {
    console.error(`[CompetitorWorker] Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
