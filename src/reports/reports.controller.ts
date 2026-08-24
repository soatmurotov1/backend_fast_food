import { Controller, Get } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('rows')
  rows() {
    return this.service.rows();
  }

  @Get('summary')
  summary() {
    return this.service.summary();
  }
}
