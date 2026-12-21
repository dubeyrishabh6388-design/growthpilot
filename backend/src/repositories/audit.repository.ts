import { prisma } from '../config/database.js';

export class AuditRepository {
  static async log(data: {
    organizationId: string;
    actorId?: string;
    action: string;
    entityType: string;
    entityId: string;
    outcome?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: any;
  }) {
    let validActorId = data.actorId;
    if (validActorId) {
      const userExists = await prisma.user.findUnique({ where: { id: validActorId }, select: { id: true } });
      if (!userExists) validActorId = undefined;
    }

    return prisma.auditLog.create({
      data: {
        organizationId: data.organizationId,
        actorId: validActorId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        outcome: data.outcome || 'SUCCESS',
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        metadata: data.metadata || {},
      },
    });
  }

  static async findLogs(organizationId: string, limit: number = 50, offset: number = 0) {
    const [total, items] = await Promise.all([
      prisma.auditLog.count({ where: { organizationId } }),
      prisma.auditLog.findMany({
        where: { organizationId },
        include: {
          actor: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { occurredAt: 'desc' },
        take: limit,
        skip: offset,
      }),
    ]);

    return { total, items };
  }
}
