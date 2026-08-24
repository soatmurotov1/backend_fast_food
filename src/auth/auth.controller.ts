import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthedRequest } from './auth.guard';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('login')
  login(@Body() body: { phone?: string; login?: string; password?: string }) {
    return this.service.signIn(
      body.phone ?? body.login ?? '',
      body.password ?? '',
    );
  }

  @Post('register')
  register(
    @Body()
    body: {
      phone: string;
      name: string;
      password: string;
      birthday?: string;
      region?: string;
    },
  ) {
    return this.service.register(body);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@Req() request: AuthedRequest) {
    return this.service.me(request.user!.sub);
  }
}
