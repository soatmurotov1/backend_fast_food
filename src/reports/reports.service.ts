import { Injectable } from '@nestjs/common';
import type { PaymentType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toApiEnum } from '../common/serializers';

const paymentLabels: Record<PaymentType, string> = {
  TERMINAL: 'Terminal',
  NAQD: 'Naqd',
  PAYME: 'Payme',
};

const dayFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

const pad = (value: number) => String(value).padStart(2, '0');

const formatDate = (value: Date) =>
  `${pad(value.getDate())}.${pad(value.getMonth() + 1)}.${value.getFullYear()}`;

const formatTime = (value: Date) =>
  `${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async rows() {
    const rows = await this.prisma.order.findMany({
      include: { branch: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return rows.map((order) => ({
      id: order.id,
      branchName: order.branch ? order.branch.nameUz : '',
      operator: order.operator,
      total: order.total,
      payment: toApiEnum(order.payment),
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      date: formatDate(order.createdAt),
      time: formatTime(order.createdAt),
    }));
  }

  async summary() {
    /* oxirgi 12 kun — Xisobot ekranidagi ikkita grafik shu oraliqni ko'rsatadi */
    const days: { label: string; start: Date; end: Date }[] = [];
    for (let offset = 11; offset >= 0; offset -= 1) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - offset);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      days.push({ label: dayFormatter.format(start), start, end });
    }

    const first = days[0];
    const last = days[days.length - 1];

    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: first.start } },
      select: { status: true, payment: true, total: true, createdAt: true },
    });

    const countIn = (status: 'CLOSED' | 'NEW', day: (typeof days)[number]) =>
      orders.filter(
        (order) =>
          order.status === status &&
          order.createdAt >= day.start &&
          order.createdAt < day.end,
      ).length;

    const allOrders = await this.prisma.order.findMany({
      select: { payment: true, total: true },
    });

    const byPayment = (['TERMINAL', 'NAQD', 'PAYME'] as PaymentType[]).map(
      (payment) => ({
        payment: toApiEnum(payment),
        label: paymentLabels[payment],
        amount: allOrders
          .filter((order) => order.payment === payment)
          .reduce((sum, order) => sum + order.total, 0),
      }),
    );

    const max = Math.max(...byPayment.map((row) => row.amount), 1);

    return {
      rangeLabel: `${formatDate(first.start)} - ${formatDate(last.start)}`,
      closedChecks: days.map((day) => ({
        label: day.label,
        value: countIn('CLOSED', day),
      })),
      cancelledChecks: days.map((day) => ({
        label: day.label,
        value: countIn('NEW', day),
      })),
      paymentsBranch: 'Barcha filiallar',
      paymentsDate: formatDate(last.start),
      payments: byPayment.map((row) => ({
        ...row,
        percent: Math.round((row.amount / max) * 100),
      })),
      paymentsTotal: byPayment.reduce((sum, row) => sum + row.amount, 0),
    };
  }
}
