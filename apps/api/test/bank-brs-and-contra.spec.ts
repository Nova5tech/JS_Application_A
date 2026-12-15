import { AccountingService } from '../src/modules/accounting/accounting.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AccountsService } from '../src/modules/masters/accounts.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { VoucherType } from '@quarrybooks/shared';

describe('Banking, Contra & BRS Reconciliation (REQ-A05 Verification)', () => {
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

  describe('Contra Voucher & Cash-Bank Movements', () => {
    it('should post Contra voucher depositing cash into bank and update balances atomically', async () => {
      const cashBefore = await accountsService.getLedgerById('90000000-0000-0000-0000-000000000001');
      const bankBefore = await accountsService.getLedgerById('90000000-0000-0000-0000-000000000002');

      const initialCash = parseFloat(cashBefore.currentBalance);
      const initialBank = parseFloat(bankBefore.currentBalance);

      const contra = await accountingService.postVoucher({
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.CONTRA,
        voucherDate: '2026-06-20',
        narration: 'Cash deposit into SBI Crusher current account',
        referenceNo: 'CHQ-DEP-001',
        lines: [
          {
            ledgerId: '90000000-0000-0000-0000-000000000002', // Bank Dr (increases)
            debit: '25000.00',
            credit: '0.00'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000001', // Cash Cr (decreases)
            debit: '0.00',
            credit: '25000.00'
          }
        ]
      });

      expect(contra.voucherNumber).toMatch(/^CNTR\/2026-27\/\d{4}$/);

      const cashAfter = await accountsService.getLedgerById('90000000-0000-0000-0000-000000000001');
      const bankAfter = await accountsService.getLedgerById('90000000-0000-0000-0000-000000000002');

      // Cash decreased by 25,000 (from initial)
      expect(parseFloat(cashAfter.currentBalance)).toBe(initialCash - 25000);

      // Bank increased by 25,000 (from initial)
      expect(parseFloat(bankAfter.currentBalance)).toBe(initialBank + 25000);
    });
  });

  describe('Bank Reconciliation Statement (BRS)', () => {
    it('should create BRS record for bank transaction and reconcile clearance date', async () => {
      // 1. Post a payment through bank
      const payment = await accountingService.postVoucher({
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.PAYMENT,
        voucherDate: '2026-06-25',
        narration: 'Cheque issued to supplier',
        referenceNo: 'CHQ-882910',
        lines: [
          {
            ledgerId: '90000000-0000-0000-0000-000000000005',
            debit: '12000.00',
            credit: '0.00'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000002', // Bank SBI
            debit: '0.00',
            credit: '12000.00'
          }
        ]
      });

      // 2. Verify unreconciled BRS record exists
      const pendingBrs = await accountingService.getBrsRecords(true);
      const matched = pendingBrs.find((r) => r.voucherId === payment.id);
      expect(matched).toBeDefined();
      expect(matched?.isReconciled).toBe(false);

      // 3. Match clearance date on bank statement
      const reconciled = await accountingService.reconcileBrs({
        voucherId: payment.id,
        clearanceDate: '2026-06-28',
        statementDate: '2026-06-28',
        notes: 'Cleared in June bank statement'
      });

      expect(reconciled.isReconciled).toBe(true);
      expect(reconciled.clearanceDate).toBe('2026-06-28');

      // 4. Verify book voucher date (2026-06-25) is unaltered
      const voucher = await accountingService.getVoucherById(payment.id);
      expect(voucher.voucherDate).toBe('2026-06-25');
    });
  });
});
