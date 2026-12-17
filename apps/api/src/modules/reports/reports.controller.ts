import {
  Controller,
  Get,
  Query,
  UseGuards,
  Header,
  BadRequestException
} from '@nestjs/common';
import { FinancialReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleName } from '@quarrybooks/shared';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FinancialReportsController {
  constructor(private readonly reportsService: FinancialReportsService) {}

  @Get('pnl')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT, RoleName.AUDITOR)
  async getProfitAndLoss(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    return this.reportsService.getProfitAndLoss(companyId, fromDate, toDate);
  }

  @Get('balancesheet')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT, RoleName.AUDITOR)
  async getBalanceSheet(
    @Query('companyId') companyId: string,
    @Query('asOfDate') asOfDate?: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    return this.reportsService.getBalanceSheet(companyId, asOfDate);
  }

  @Get('stock-valuation')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT, RoleName.AUDITOR, RoleName.STORE_KEEPER)
  async getStockValuation(
    @Query('companyId') companyId: string,
    @Query('asOfDate') asOfDate?: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    return this.reportsService.getStockValuationReport(companyId, asOfDate);
  }

  @Get('export')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT, RoleName.AUDITOR)
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="quarrybooks-financial-report.csv"')
  async exportCsv(
    @Query('reportType') reportType: 'pnl' | 'balancesheet' | 'stock',
    @Query('companyId') companyId: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    if (!reportType) throw new BadRequestException('reportType query parameter is required');
    return this.reportsService.exportReportCsv(reportType, companyId);
  }

  @Get('dashboard-summary')
  async getDashboardSummary(
    @Query('companyId') companyId: string,
    @Query('date') date?: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    return this.reportsService.getDashboardSummary(companyId, date);
  }

  @Get('sales-analysis')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT, RoleName.AUDITOR, RoleName.BILLING_OPERATOR)
  async getSalesAnalysis(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    return this.reportsService.getSalesAnalysis(companyId, fromDate, toDate);
  }

  @Get('purchase-analysis')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT, RoleName.AUDITOR)
  async getPurchaseAnalysis(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    if (!companyId) throw new BadRequestException('companyId query parameter is required');
    return this.reportsService.getPurchaseAnalysis(companyId, fromDate, toDate);
  }
}
