import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { SalesService } from './sales.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CreateSalesInvoiceRequestDto, AllocateReceiptRequestDto } from './dto/sales-invoice.dto';
import { CreateDeliveryChallanRequestDto } from './dto/challan.dto';

@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post('invoices')
  @RequirePermissions('manage:sales')
  createInvoice(@Body() dto: CreateSalesInvoiceRequestDto, @Request() req: any) {
    return this.salesService.createSalesInvoice(dto, req.user);
  }

  @Get('invoices')
  @RequirePermissions('view:sales')
  getInvoices(@Query('companyId') companyId: string) {
    return this.salesService.getInvoices(companyId);
  }

  @Get('invoices/:id')
  @RequirePermissions('view:sales')
  getInvoiceById(@Param('id') id: string) {
    return this.salesService.getInvoiceById(id);
  }

  @Post('challans')
  @RequirePermissions('manage:sales')
  createChallan(@Body() dto: CreateDeliveryChallanRequestDto, @Request() req: any) {
    return this.salesService.createDeliveryChallan(dto, req.user);
  }

  @Get('challans')
  @RequirePermissions('view:sales')
  getChallans(@Query('companyId') companyId: string) {
    return this.salesService.getDeliveryChallans(companyId);
  }

  @Post('allocate-receipt')
  @RequirePermissions('manage:sales')
  allocateReceipt(@Body() dto: AllocateReceiptRequestDto) {
    return this.salesService.allocateReceiptToInvoices(dto);
  }

  @Get('ageing')
  @RequirePermissions('view:reports')
  getDebtorAgeing(
    @Query('companyId') companyId: string,
    @Query('asOfDate') asOfDate?: string
  ) {
    return this.salesService.getDebtorAgeing(companyId, asOfDate);
  }

  @Get('overdue-alerts')
  @RequirePermissions('view:sales')
  getOverdueAlerts(@Query('companyId') companyId: string) {
    return this.salesService.getOverdueAlerts(companyId);
  }
}
