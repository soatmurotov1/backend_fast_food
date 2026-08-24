import { Injectable } from '@nestjs/common';
import type { CatalogStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { catalogInclude, toCatalog, toDbEnum } from '../common/serializers';

interface CatalogInput {
  nameUz?: string;
  nameRu?: string;
  branchId?: string | null;
  status?: string;
  /** Katalogga kiruvchi maxsulotlar (to'liq ro'yxat). */
  productIds?: string[];
}

@Injectable()
export class CatalogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const rows = await this.prisma.catalog.findMany({
      include: catalogInclude,
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toCatalog);
  }

  async create(input: CatalogInput) {
    const row = await this.prisma.catalog.create({
      data: {
        nameUz: input.nameUz ?? '',
        nameRu: input.nameRu ?? '',
        status: input.status ? toDbEnum<CatalogStatus>(input.status) : 'ACTIVE',
        branchId: input.branchId || null,
        products: { connect: this.connect(input.productIds) },
      },
      include: catalogInclude,
    });
    return toCatalog(row);
  }

  async update(id: string, input: CatalogInput) {
    const row = await this.prisma.catalog.update({
      where: { id },
      data: {
        ...(input.nameUz !== undefined ? { nameUz: input.nameUz } : {}),
        ...(input.nameRu !== undefined ? { nameRu: input.nameRu } : {}),
        ...(input.branchId !== undefined
          ? { branchId: input.branchId || null }
          : {}),
        ...(input.status
          ? { status: toDbEnum<CatalogStatus>(input.status) }
          : {}),
        // ro'yxat kelsa — maxsulotlar to'liq almashtiriladi
        ...(input.productIds
          ? { products: { set: this.connect(input.productIds) } }
          : {}),
      },
      include: catalogInclude,
    });
    return toCatalog(row);
  }

  async remove(id: string) {
    await this.prisma.catalog.delete({ where: { id } });
  }

  private connect(productIds?: string[]) {
    return (productIds ?? [])
      .filter(Boolean)
      .map((productId) => ({ id: productId }));
  }
}
