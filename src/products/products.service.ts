import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { toProduct } from '../common/serializers';

interface ProductInput {
  name?: string;
  description?: string;
  price?: number;
  image?: string | null;
  categoryId?: string | null;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const rows = await this.prisma.product.findMany({
      include: { category: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toProduct);
  }

  async findOne(id: string) {
    const row = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!row) throw new NotFoundException('Maxsulot topilmadi');
    return toProduct(row);
  }

  async create(input: ProductInput) {
    const row = await this.prisma.product.create({
      data: {
        name: input.name ?? '',
        description: input.description ?? '',
        price: Number(input.price ?? 0),
        image: input.image ?? null,
        categoryId: input.categoryId || null,
      },
      include: { category: true },
    });
    return toProduct(row);
  }

  async update(id: string, input: ProductInput) {
    const row = await this.prisma.product.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.price !== undefined ? { price: Number(input.price) } : {}),
        ...(input.image !== undefined ? { image: input.image } : {}),
        ...(input.categoryId !== undefined
          ? { categoryId: input.categoryId || null }
          : {}),
      },
      include: { category: true },
    });
    return toProduct(row);
  }

  async remove(id: string) {
    await this.prisma.product.delete({ where: { id } });
  }
}
