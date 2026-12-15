import { Test, TestingModule } from '@nestjs/testing';
import { FinancialReportsService } from '../src/modules/reports/reports.service';
import { SalesService } from '../src/modules/sales/sales.service';
import { MastersModule } from '../src/modules/masters/masters.module';
import { CompanyModule } from '../src/modules/company/company.module';
import { AccountingModule } from '../src/modules/accounting/accounting.module';
import { InventoryModule } from '../src/modules/inventory/inventory.module';
import { SalesModule } from '../src/modules/sales/sales.module';
import { PurchasesModule } from '../src/modules/purchases/purchases.module';
import { AuditModule } from '../src/modules/audit/audit.module';

describe('Financial Profit & Loss Statement (P&L Engine)', () => {
  let reportsService: FinancialReportsService;
  let salesService: SalesService;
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
    salesService = module.get<SalesService>(SalesService);
  });

  it('should accurately calculate quarry operating revenue, direct production costs, and gross profit', async () => {
    // Post a sales invoice
    await salesService.createSalesInvoice(
      {
        companyId,
        invoiceDate: '2026-05-20',
        customerPartyId: '70000000-0000-0000-0000-000000000001',
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        driverName: 'K. Subba Rao',
        destinationSite: 'NH-16 Flyover Bridge Site',
        isInterstate: false,
        lines: [
          {
            materialId: '80000000-0000-0000-0000-000000000002', // 20mm
            materialName: '20mm Graded Aggregate',
            hsnCode: '25171010',
            quantity: 100.0,
            unitRate: 480.0,
            gstRatePercent: 5.0
          }
        ]
      },
      { id: '10000000-0000-0000-0000-000000000001', username: 'admin' }
    );

    const pnl = await reportsService.getProfitAndLoss(companyId);

    expect(pnl.companyId).toBe(companyId);
    expect(pnl.salesRevenue).toBeGreaterThanOrEqual(48000.0);
    expect(pnl.totalIncome).toBe(pnl.salesRevenue);
    expect(pnl.openingStockValue).toBeGreaterThan(0);
    expect(pnl.totalDirectCosts).toBeGreaterThanOrEqual(0);
    expect(pnl.grossProfit).toBe(parseFloat((pnl.totalIncome - pnl.totalDirectCosts).toFixed(2)));
  });

  it('should deduct administrative overheads, depreciation, and finance costs to yield Net Profit', async () => {
    const pnl = await reportsService.getProfitAndLoss(companyId);

    expect(pnl.administrativeExpenses).toBeGreaterThan(0);
    expect(pnl.depreciationPlantAndMachinery).toBeGreaterThan(0);
    expect(pnl.financeCostsAndBankCharges).toBeGreaterThan(0);
    expect(pnl.totalIndirectExpenses).toBe(
      parseFloat(
        (pnl.administrativeExpenses + pnl.depreciationPlantAndMachinery + pnl.financeCostsAndBankCharges).toFixed(2)
      )
    );
    expect(pnl.netProfitBeforeTax).toBe(
      parseFloat((pnl.grossProfit - pnl.totalIndirectExpenses).toFixed(2))
    );
  });

  it('should compute valid profit margin percentages without division by zero', async () => {
    const pnl = await reportsService.getProfitAndLoss(companyId);

    if (pnl.totalIncome > 0) {
      const expectedGpMargin = parseFloat(((pnl.grossProfit / pnl.totalIncome) * 100).toFixed(2));
      const expectedNpMargin = parseFloat(((pnl.netProfitBeforeTax / pnl.totalIncome) * 100).toFixed(2));
      expect(pnl.grossProfitMarginPercent).toBe(expectedGpMargin);
      expect(pnl.netProfitMarginPercent).toBe(expectedNpMargin);
    } else {
      expect(pnl.grossProfitMarginPercent).toBe(0);
      expect(pnl.netProfitMarginPercent).toBe(0);
    }
  });
});
