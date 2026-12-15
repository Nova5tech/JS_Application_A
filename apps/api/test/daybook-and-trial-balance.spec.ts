import { AccountingService } from '../src/modules/accounting/accounting.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AccountsService } from '../src/modules/masters/accounts.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { VoucherType } from '@quarrybooks/shared';

describe('Day Book, Ledger Statement & Trial Balance (REQ-A10 Verification)', () => {
  let accountingService: AccountingService;
  let companyService: CompanyService;
  let accountsService: AccountsService;
  let auditService: AuditService;

  const companyId = '50000000-0000-0000-0000-000000000001';
  const fyId = '60000000-0000-0000-0000-000000000001';

  beforeEach(() => {
    auditService = {
      logEvent: jest.fn().mockResolvedValue({ id: 'mock-audit-id' })
    } as unknown as AuditService;

    companyService = new CompanyService(auditService);
    accountsService = new AccountsService(auditService);
    accountingService = new AccountingService(companyService, accountsService, auditService);
  });

  describe('Day Book Query', () => {
    it('should aggregate all transactions posted on a given date', async () => {
      await accountingService.postVoucher({
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: '2026-07-01',
        narration: 'Receipt from customer',
        lines: [
          {
            ledgerId: '90000000-0000-0000-0000-000000000001',
            debit: '10000.00',
            credit: '0.00'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000003',
            debit: '0.00',
            credit: '10000.00'
          }
        ]
      });

      const dayBook = await accountingService.getDayBook(companyId, '2026-07-01');
      expect(dayBook.length).toBeGreaterThanOrEqual(1);
      expect(dayBook[0].totalDebit).toBe('10000.00');
      expect(dayBook[0].totalCredit).toBe('10000.00');
    });
  });

  describe('Ledger Statement Running Balance', () => {
    it('should calculate running balance accurately for Cash-in-Hand', async () => {
      // Post an inward receipt: +15,000 cash
      await accountingService.postVoucher({
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: '2026-07-02',
        narration: 'Cash sale receipt',
        lines: [
          {
            ledgerId: '90000000-0000-0000-0000-000000000001', // Cash Dr
            debit: '15000.00',
            credit: '0.00'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000004', // Sales Cr
            debit: '0.00',
            credit: '15000.00'
          }
        ]
      });

      const statement = await accountingService.getLedgerStatement('90000000-0000-0000-0000-000000000001');
      expect(statement.openingBalance).toBe('50000.00');
      expect(parseFloat(statement.totalDebitMovement)).toBeGreaterThanOrEqual(15000);
      expect(statement.lines.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Trial Balance Grand Total Equality (Total Dr == Total Cr)', () => {
    it('should generate balanced Trial Balance across all company accounts', async () => {
      const trialBalance = await accountingService.getTrialBalance(companyId);

      expect(trialBalance.items.length).toBeGreaterThan(0);
      expect(trialBalance.isBalanced).toBe(true);
      expect(trialBalance.totalDebit).toBe(trialBalance.totalCredit);
    });
  });
});
