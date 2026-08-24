import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { toCategory } from '../common/serializers';

interface CategoryInput {
  nameUz?: string;
  nameRu?: string;
  parentId?: string | null;
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const rows = await this.prisma.category.findMany({
      include: { parent: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toCategory);
  }

  async findOne(id: string) {
    const row = await this.prisma.category.findUnique({
      where: { id },
      include: { parent: true },
    });
    if (!row) throw new NotFoundException('Kategoriya topilmadi');
    return toCategory(row);
  }

  async create(input: CategoryInput) {
    const row = await this.prisma.category.create({
      data: {
        nameUz: input.nameUz ?? '',
        nameRu: input.nameRu ?? '',
        parentId: input.parentId || null,
      },
      include: { parent: true },
    });
    return toCategory(row);
  }

  async update(id: string, input: CategoryInput) {
    const row = await this.prisma.category.update({
      where: { id },
      data: {
        ...(input.nameUz !== undefined ? { nameUz: input.nameUz } : {}),
        ...(input.nameRu !== undefined ? { nameRu: input.nameRu } : {}),
        ...(input.parentId !== undefined
          ? { parentId: input.parentId || null }
          : {}),
      },
      include: { parent: true },
    });
    return toCategory(row);
  }

  async remove(id: string) {
    await this.prisma.category.delete({ where: { id } });
  }
}
