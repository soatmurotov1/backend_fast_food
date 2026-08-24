import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type AuthedRequest } from '../auth/auth.guard';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Get()
  findAll(@Query('status') status?: string) {
    return this.service.findAll(status);
  }

  /** CLIENT_APP: faqat o'z buyurtmalari. */
  @Get('my')
  @UseGuards(AuthGuard)
  findMine(@Req() request: AuthedRequest) {
    return this.service.findForClient(request.user!.sub);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  /** Buyurtma berish uchun avval tizimga kirish shart. */
  @Post()
  @UseGuards(AuthGuard)
  create(@Req() request: AuthedRequest, @Body() body: Record<string, never>) {
    return this.service.create({ ...body, clientId: request.user!.sub });
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.service.setStatus(id, status);
  }

  @Patch(':id/rating')
  @UseGuards(AuthGuard)
  rate(
    @Param('id') id: string,
    @Body() body: { foodRating?: number; serviceRating?: number },
  ) {
    return this.service.rate(id, body.foodRating, body.serviceRating);
  }
}
