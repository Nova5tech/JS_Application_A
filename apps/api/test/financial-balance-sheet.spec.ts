import { Test, TestingModule } from '@nestjs/testing';
import { FinancialReportsService } from '../src/modules/reports/reports.service';
import { MastersModule } from '../src/modules/masters/masters.module';
import { CompanyModule } from '../src/modules/company/company.module';
import { AccountingModule } from '../src/modules/accounting/accounting.module';
import { InventoryModule } from '../src/modules/inventory/inventory.module';
import { SalesModule } from '../src/modules/sales/sales.module';
import { PurchasesModule } from '../src/modules/purchases/purchases.module';
import { AuditModule } from '../src/modules/audit/audit.module';

describe('Financial Balance Sheet (Assets & Liabilities Verification)', () => {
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

  it('should generate a balanced Balance Sheet where Total Assets === Total Liabilities', async () => {
    const bs = await reportsService.getBalanceSheet(companyId);

    expect(bs.companyId).toBe(companyId);
    expect(bs.totalAssets).toBeGreaterThan(0);
    expect(bs.totalLiabilities).toBeGreaterThan(0);
    expect(Math.abs(bs.difference)).toBeLessThan(1.0);
    expect(bs.isBalanced).toBe(true);
  });

  it('should include closing stock valuation, debtors, fixed assets, and cash balances on the Asset side', async () => {
    const bs = await reportsService.getBalanceSheet(companyId);

    expect(bs.fixedAssetsNet).toBeGreaterThan(0);
    expect(bs.closingStockValue).toBeGreaterThan(0);
    expect(bs.cashAndBankBalances).toBeGreaterThan(0);
    expect(bs.sundryDebtors).toBeGreaterThanOrEqual(0);
    expect(bs.loansAdvancesAndGstItc).toBeGreaterThanOrEqual(0);

    const expectedAssets = parseFloat(
      (
        bs.fixedAssetsNet +
        bs.closingStockValue +
        bs.sundryDebtors +
        bs.cashAndBankBalances +
        bs.loansAdvancesAndGstItc
      ).toFixed(2)
    );
    expect(bs.totalAssets).toBe(expectedAssets);
  });

  it('should include partners capital, retained earnings, loans, creditors, and statutory dues on the Liabilities side', async () => {
    const bs = await reportsService.getBalanceSheet(companyId);

    expect(bs.partnersCapital).toBeGreaterThan(0);
    expect(bs.termLoansAndBorrowings).toBeGreaterThan(0);
    expect(bs.sundryCreditors).toBeGreaterThanOrEqual(0);
    expect(bs.statutoryDuesAndTaxesPayable).toBeGreaterThanOrEqual(0);

    const expectedLiabilities = parseFloat(
      (
        bs.partnersCapital +
        bs.retainedEarnings +
        bs.termLoansAndBorrowings +
        bs.sundryCreditors +
        bs.statutoryDuesAndTaxesPayable +
        bs.otherCurrentLiabilities
      ).toFixed(2)
    );
    expect(bs.totalLiabilities).toBe(expectedLiabilities);
  });
});
