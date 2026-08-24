import { Injectable } from '@nestjs/common';
import type { CustomerStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toCustomer, toDbEnum } from '../common/serializers';

interface CustomerInput {
  name?: string;
  phone?: string;
  ordersCount?: number;
  status?: string;
}

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const rows = await this.prisma.customer.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toCustomer);
  }

  async create(input: CustomerInput) {
    const row = await this.prisma.customer.create({
      data: {
        name: input.name ?? '',
        phone: input.phone ?? '',
        ordersCount: Number(input.ordersCount ?? 0),
        status: input.status
          ? toDbEnum<CustomerStatus>(input.status)
          : 'ACTIVE',
      },
    });
    return toCustomer(row);
  }

  async update(id: string, input: CustomerInput) {
    const row = await this.prisma.customer.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.ordersCount !== undefined
          ? { ordersCount: Number(input.ordersCount) }
          : {}),
        ...(input.status !== undefined
          ? { status: toDbEnum<CustomerStatus>(input.status) }
          : {}),
      },
    });
    return toCustomer(row);
  }

  async remove(id: string) {
    await this.prisma.customer.delete({ where: { id } });
  }
}
