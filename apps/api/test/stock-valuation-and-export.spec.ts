import { Test, TestingModule } from '@nestjs/testing';
import { FinancialReportsService } from '../src/modules/reports/reports.service';
import { MastersModule } from '../src/modules/masters/masters.module';
import { CompanyModule } from '../src/modules/company/company.module';
import { AccountingModule } from '../src/modules/accounting/accounting.module';
import { InventoryModule } from '../src/modules/inventory/inventory.module';
import { SalesModule } from '../src/modules/sales/sales.module';
import { PurchasesModule } from '../src/modules/purchases/purchases.module';
import { AuditModule } from '../src/modules/audit/audit.module';

describe('Stock Valuation & Financial Export Engine', () => {
  let reportsService: FinancialReportsService;
  const companyId = '50000000-0000-0000-0000-000000000001';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        CompanyModule,
        MastersModule,
        AccountingModule,
        InventoryModule,
        SalesModule,
        PurchasesModule,
        AuditModule
      ],
      providers: [FinancialReportsService]
    }).compile();

    reportsService = module.get<FinancialReportsService>(FinancialReportsService);
  });

  it('should generate an itemized stock valuation report with quantity and standard cost rates', async () => {
    const stock = await reportsService.getStockValuationReport(companyId);

    expect(stock.companyId).toBe(companyId);
    expect(stock.items.length).toBeGreaterThan(0);
    expect(stock.totalInventoryValue).toBeGreaterThan(0);

    for (const item of stock.items) {
      expect(item.materialName).toBeDefined();
      expect(item.currentQuantity).toBeGreaterThanOrEqual(0);
      expect(item.valuationRate).toBeGreaterThan(0);
      expect(item.totalValue).toBe(
        parseFloat((item.currentQuantity * item.valuationRate).toFixed(2))
      );
    }
  });

  it('should export clean CSV files for P&L, Balance Sheet, and Stock Valuation', async () => {
    const pnlCsv = await reportsService.exportReportCsv('pnl', companyId);
    expect(pnlCsv).toContain('QUARRYBOOKS — APPLICATION A');
    expect(pnlCsv).toContain('PROFIT AND LOSS STATEMENT');
    expect(pnlCsv).toContain('Sales Revenue');
    expect(pnlCsv).toContain('NET PROFIT BEFORE TAX');

    const bsCsv = await reportsService.exportReportCsv('balancesheet', companyId);
    expect(bsCsv).toContain('BALANCE SHEET AS AT');
    expect(bsCsv).toContain('TOTAL LIABILITIES');
    expect(bsCsv).toContain('TOTAL ASSETS');
    expect(bsCsv).toContain('BALANCED');

    const stockCsv = await reportsService.exportReportCsv('stock', companyId);
    expect(stockCsv).toContain('STOCK VALUATION REGISTER AS AT');
    expect(stockCsv).toContain('TOTAL INVENTORY VALUATION');
  });
});
