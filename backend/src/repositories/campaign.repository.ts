import { prisma } from '../config/database.js';

export class CampaignRepository {
  static async findAll(organizationId: string) {
    return prisma.campaign.findMany({
      where: { organizationId },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: {
            contentItems: true,
            socialPosts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async findById(id: string, organizationId: string) {
    return prisma.campaign.findFirst({
      where: { id, organizationId },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
        contentItems: true,
        socialPosts: true,
      },
    });
  }

  static async create(data: {
    organizationId: string;
    name: string;
    channel?: string;
    goal?: string;
    budgetMicros?: bigint;
    currency?: string;
    startDate: Date;
    endDate?: Date;
    ownerId?: string;
  }) {
    return prisma.campaign.create({
      data: {
        organizationId: data.organizationId,
        name: data.name,
        channel: data.channel || 'MULTI_CHANNEL',
        goal: data.goal || 'LEAD_GENERATION',
        budgetMicros: data.budgetMicros || BigInt(0),
        currency: data.currency || 'USD',
        startDate: data.startDate,
        endDate: data.endDate,
        status: 'PLANNED',
        ownerId: data.ownerId,
      },
    });
  }
}
