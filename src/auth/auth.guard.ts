import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { SessionPayload } from './auth.service';

export interface AuthedRequest extends Request {
  user?: SessionPayload;
}

/** Buyurtma berish kabi amallar uchun majburiy: Bearer token bo'lishi shart. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const header = request.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Avval tizimga kiring');
    }

    try {
      request.user = await this.jwt.verifyAsync<SessionPayload>(token);
      return true;
    } catch {
      throw new UnauthorizedException('Sessiya muddati tugagan, qayta kiring');
    }
  }
}
