import { prisma } from '../config/database.js';

export class OrganizationRepository {
  static async findById(id: string) {
    return prisma.organization.findUnique({
      where: { id },
      include: {
        brands: {
          include: { websites: true },
        },
        websites: true,
      },
    });
  }

  static async findAllForUser(userId: string) {
    const memberships = await prisma.membership.findMany({
      where: { userId, status: 'ACTIVE' },
      include: {
        organization: {
          include: {
            brands: true,
            websites: true,
          },
        },
      },
    });
    return memberships.map((m) => ({
      ...m.organization,
      userRole: m.role,
      membershipId: m.id,
    }));
  }

  static async createWithAdmin(data: {
    name: string;
    slug: string;
    userId: string;
    timezone?: string;
    currency?: string;
  }) {
    // Atomic Prisma transaction: create organization and assign user as ORG_ADMIN
    return prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: data.name,
          slug: data.slug,
          timezone: data.timezone || 'UTC',
          currency: data.currency || 'USD',
          status: 'ACTIVE',
        },
      });

      const membership = await tx.membership.create({
        data: {
          organizationId: org.id,
          userId: data.userId,
          role: 'ORG_ADMIN',
          status: 'ACTIVE',
        },
      });

      return { ...org, userRole: membership.role, membershipId: membership.id };
    });
  }

  static async getMembers(organizationId: string) {
    return prisma.membership.findMany({
      where: { organizationId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            status: true,
          },
        },
      },
    });
  }

  static async addMember(organizationId: string, userId: string, role: string) {
    return prisma.membership.upsert({
      where: {
        organizationId_userId: { organizationId, userId },
      },
      update: { role, status: 'ACTIVE' },
      create: {
        organizationId,
        userId,
        role,
        status: 'ACTIVE',
      },
    });
  }
}
