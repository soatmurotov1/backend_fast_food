import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { toBranch } from '../common/serializers';

interface BranchInput {
  nameUz?: string;
  nameRu?: string;
  landmark?: string;
  opensAt?: string;
  closesAt?: string;
  address?: string;
}

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const rows = await this.prisma.branch.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toBranch);
  }

  async create(input: BranchInput) {
    const row = await this.prisma.branch.create({
      data: {
        nameUz: input.nameUz ?? '',
        nameRu: input.nameRu ?? '',
        landmark: input.landmark ?? '',
        opensAt: input.opensAt ?? '09:00',
        closesAt: input.closesAt ?? '20:00',
        address: input.address ?? '',
      },
    });
    return toBranch(row);
  }

  async update(id: string, input: BranchInput) {
    const row = await this.prisma.branch.update({ where: { id }, data: input });
    return toBranch(row);
  }

  async remove(id: string) {
    await this.prisma.branch.delete({ where: { id } });
  }
}
