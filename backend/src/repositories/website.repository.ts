import { prisma } from '../config/database.js';

export class WebsiteRepository {
  static async findAll(organizationId: string) {
    return prisma.website.findMany({
      where: { organizationId },
      include: {
        brand: true,
        crawlRuns: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            seoIssues: true,
            keywords: true,
            backlinks: true,
          },
        },
      },
    });
  }

  static async findById(id: string, organizationId: string) {
    return prisma.website.findFirst({
      where: { id, organizationId },
      include: {
        brand: true,
        crawlRuns: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        seoIssues: {
          take: 50,
          orderBy: { severity: 'asc' },
        },
      },
    });
  }

  static async create(data: {
    organizationId: string;
    brandId?: string;
    url: string;
    domain: string;
    ownerId?: string;
  }) {
    return prisma.website.create({
      data: {
        organizationId: data.organizationId,
        brandId: data.brandId,
        url: data.url,
        domain: data.domain,
        ownerId: data.ownerId,
        status: 'ACTIVE',
        isVerified: true,
      },
    });
  }

  static async getBrands(organizationId: string) {
    return prisma.brand.findMany({
      where: { organizationId },
      include: {
        websites: true,
      },
    });
  }

  static async createBrand(data: {
    organizationId: string;
    name: string;
    market?: string;
    language?: string;
    tags?: string[];
  }) {
    return prisma.brand.create({
      data: {
        organizationId: data.organizationId,
        name: data.name,
        market: data.market,
        language: data.language || 'en',
        tags: data.tags || [],
      },
    });
  }
}
