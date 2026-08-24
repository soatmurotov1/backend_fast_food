import { Injectable, NotFoundException } from '@nestjs/common';
import type { OrderStatus, PaymentType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { orderInclude, toDbEnum, toOrder } from '../common/serializers';

interface CreateOrderInput {
  customerName?: string;
  customerPhone?: string;
  address?: string;
  payment?: string;
  operator?: string;
  branchId?: string;
  clientId?: string;
  deliveryPrice?: number;
  items?: { productId?: string; name: string; qty: number; price: number }[];
}

const DEFAULT_DELIVERY = 5000;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: string) {
    const rows = await this.prisma.order.findMany({
      where: status ? { status: toDbEnum<OrderStatus>(status) } : undefined,
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toOrder);
  }

  /** CLIENT_APP dagi "Buyurtmalar tarixi" — faqat shu foydalanuvchi buyurtmalari. */
  async findForClient(clientId: string) {
    const rows = await this.prisma.order.findMany({
      where: { clientId },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toOrder);
  }

  async findOne(id: string) {
    const row = await this.prisma.order.findUnique({
      where: { id },
      include: orderInclude,
    });
    if (!row) throw new NotFoundException('Buyurtma topilmadi');
    return toOrder(row);
  }

  async create(input: CreateOrderInput) {
    const items = (input.items ?? []).map((item) => ({
      productId: item.productId || null,
      name: item.name,
      qty: Number(item.qty) || 1,
      price: Number(item.price) || 0,
    }));

    const itemsTotal = items.reduce(
      (sum, item) => sum + item.qty * item.price,
      0,
    );
    const deliveryPrice = Number(input.deliveryPrice ?? DEFAULT_DELIVERY);

    const branchId =
      input.branchId ??
      (await this.prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } }))
        ?.id ??
      null;

    const row = await this.prisma.order.create({
      data: {
        number: await this.nextNumber(),
        status: 'NEW',
        customerName: input.customerName ?? '',
        customerPhone: input.customerPhone ?? '',
        address: input.address ?? '',
        payment: input.payment ? toDbEnum<PaymentType>(input.payment) : 'PAYME',
        operator: input.operator ?? 'Komilova M',
        branchId,
        clientId: input.clientId ?? null,
        itemsTotal,
        deliveryPrice,
        total: itemsTotal + deliveryPrice,
        items: { create: items },
      },
      include: orderInclude,
    });

    return toOrder(row);
  }

  async setStatus(id: string, status: string) {
    const row = await this.prisma.order.update({
      where: { id },
      data: { status: toDbEnum<OrderStatus>(status) },
      include: orderInclude,
    });
    return toOrder(row);
  }

  /** CLIENT_APP: "Qaydnojoida mazali" va "Xizmat sifati" bahosi. */
  async rate(id: string, foodRating?: number, serviceRating?: number) {
    const row = await this.prisma.order.update({
      where: { id },
      data: {
        ...(foodRating !== undefined ? { foodRating: Number(foodRating) } : {}),
        ...(serviceRating !== undefined
          ? { serviceRating: Number(serviceRating) }
          : {}),
      },
      include: orderInclude,
    });
    return toOrder(row);
  }

  /** Ekranlardagidek ketma-ket 4 xonali raqam. */
  private async nextNumber(): Promise<string> {
    const last = await this.prisma.order.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { number: true },
    });
    const previous = Number(last?.number ?? 8500);
    return String(Number.isFinite(previous) ? previous + 1 : 8501);
  }
}
