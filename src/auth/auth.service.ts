import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { toUser } from '../common/serializers';

export interface SessionPayload {
  sub: string;
  phone: string;
  role: string;
}

/** Faqat raqamlarni qoldiradi, shunda "(+99 893) 461-41-88" ham mos keladi. */
function normalizePhone(value: string): string {
  return (value ?? '').replace(/\D/g, '');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Bitta kirish nuqtasi: telefon + parol.
   *
   * Agar kiritilgan ma'lumot .env dagi ADMIN_PHONE/ADMIN_PASSWORD bilan bir xil
   * bo'lsa — javobda `target: 'web'` qaytadi va frontend WEB admin panelni ochadi.
   * Aks holda oddiy mijoz sifatida CLIENT_APP ga qaytariladi.
   */
  async signIn(identifier: string, password: string) {
    const adminPhone = normalizePhone(
      this.config.get<string>('ADMIN_PHONE') ?? '',
    );
    const adminLogin = this.config.get<string>('ADMIN_LOGIN') ?? '';
    const adminPassword = this.config.get<string>('ADMIN_PASSWORD') ?? '';
    const entered = normalizePhone(identifier);

    const matchesAdmin =
      password === adminPassword &&
      ((adminPhone !== '' && entered === adminPhone) ||
        (adminLogin !== '' && identifier === adminLogin));

    if (matchesAdmin) {
      const admin = await this.ensureAdmin(adminPhone, adminPassword);
      return this.session(
        admin.id,
        admin.phone,
        'ADMIN',
        admin.name,
        'web',
        admin.address,
      );
    }

    const user =
      (await this.findByPhone(entered)) ??
      (await this.prisma.user.findFirst({ where: { login: identifier } }));
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException("Telefon raqam yoki parol noto'g'ri");
    }

    return this.session(
      user.id,
      user.phone,
      user.role,
      user.name,
      user.role === 'CLIENT' ? 'app' : 'web',
      user.address,
    );
  }

  /** CLIENT_APP dagi "Ro'yhatdan o'tish". */
  async register(input: {
    phone: string;
    name: string;
    password: string;
    birthday?: string;
    region?: string;
  }) {
    const phone = normalizePhone(input.phone);
    const existing = await this.findByPhone(phone);
    if (existing)
      throw new ConflictException("Bu raqam allaqachon ro'yxatdan o'tgan");

    const user = await this.prisma.user.create({
      data: {
        phone: input.phone,
        name: input.name,
        passwordHash: await bcrypt.hash(input.password, 10),
        role: 'CLIENT',
        birthday: input.birthday,
        region: input.region,
      },
    });

    return this.session(
      user.id,
      user.phone,
      user.role,
      user.name,
      'app',
      user.address,
    );
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { branch: true },
    });
    if (!user) throw new UnauthorizedException('Foydalanuvchi topilmadi');
    return toUser(user);
  }

  /** Telefon raqam formati har xil yozilishi mumkin, shuning uchun raqamlar bo'yicha qidiramiz. */
  private async findByPhone(digits: string) {
    if (!digits) return null;
    const users = await this.prisma.user.findMany();
    return users.find((user) => normalizePhone(user.phone) === digits) ?? null;
  }

  /** .env dagi admin bazada yo'q bo'lsa, birinchi kirishda yaratiladi. */
  private async ensureAdmin(phoneDigits: string, password: string) {
    const existing = await this.findByPhone(phoneDigits);
    if (existing) return existing;

    return this.prisma.user.create({
      data: {
        phone: this.config.get<string>('ADMIN_PHONE') ?? phoneDigits,
        login: this.config.get<string>('ADMIN_LOGIN') ?? 'admin',
        name: this.config.get<string>('ADMIN_NAME') ?? 'Komilova M',
        passwordHash: await bcrypt.hash(password, 10),
        role: 'ADMIN',
      },
    });
  }

  private async session(
    id: string,
    phone: string,
    role: string,
    name: string,
    target: 'web' | 'app',
    address?: string | null,
  ) {
    const payload: SessionPayload = { sub: id, phone, role };
    return {
      token: await this.jwt.signAsync(payload),
      user: {
        id,
        name,
        phone,
        role: role.toLowerCase(),
        address: address ?? '',
      },
      target,
    };
  }
}
