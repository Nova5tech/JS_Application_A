import { Controller, Get, Post, Body, Query, UseGuards, Request } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CreatePurchaseBillRequestDto, AllocateSupplierPaymentRequestDto } from './dto/purchase-bill.dto';

@Controller('purchases')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post('bills')
  @RequirePermissions('manage:purchases')
  createPurchaseBill(@Body() dto: CreatePurchaseBillRequestDto, @Request() req: any) {
    return this.purchasesService.createPurchaseBill(dto, req.user);
  }

  @Get('bills')
  @RequirePermissions('view:purchases')
  getPurchaseBills(@Query('companyId') companyId: string) {
    return this.purchasesService.getPurchaseBills(companyId);
  }

  @Post('allocate-payment')
  @RequirePermissions('manage:purchases')
  allocatePayment(@Body() dto: AllocateSupplierPaymentRequestDto) {
    return this.purchasesService.allocateSupplierPayment(dto);
  }

  @Get('ageing')
  @RequirePermissions('view:reports')
  getCreditorAgeing(
    @Query('companyId') companyId: string,
    @Query('asOfDate') asOfDate?: string
  ) {
    return this.purchasesService.getCreditorAgeing(companyId, asOfDate);
  }

  @Get('due-this-week')
  @RequirePermissions('view:purchases')
  getDueThisWeek(
    @Query('companyId') companyId: string,
    @Query('referenceDate') referenceDate?: string
  ) {
    return this.purchasesService.getDueThisWeek(companyId, referenceDate);
  }

  @Get('reports/gstr1')
  @RequirePermissions('view:reports')
  getGstr1Report(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    return this.purchasesService.getGstr1Summary(companyId, fromDate, toDate);
  }

  @Get('reports/gstr3b')
  @RequirePermissions('view:reports')
  getGstr3bReport(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    return this.purchasesService.getGstr3bSummary(companyId, fromDate, toDate);
  }

  @Get('reports/hsn-summary')
  @RequirePermissions('view:reports')
  getHsnSummaryReport(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    return this.purchasesService.getHsnSummary(companyId, fromDate, toDate);
  }

  @Get('reports/tds')
  @RequirePermissions('view:reports')
  getTdsRegister(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    return this.purchasesService.getTdsRegister(companyId, fromDate, toDate);
  }
}
