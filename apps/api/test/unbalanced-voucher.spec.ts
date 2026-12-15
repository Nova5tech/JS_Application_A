import { AccountingService } from '../src/modules/accounting/accounting.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AccountsService } from '../src/modules/masters/accounts.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { VoucherType } from '@quarrybooks/shared';
import { BadRequestException } from '@nestjs/common';

describe('Double-Entry Balancing & Voucher Posting (REQ-A05, NFR-04 Verification)', () => {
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

  describe('Double-Entry Balancing Invariant', () => {
    it('should successfully post a balanced voucher (Debit == Credit)', async () => {
      const voucher = await accountingService.postVoucher({
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.PAYMENT,
        voucherDate: '2026-06-12',
        narration: 'Payment for crusher maintenance spares via SBI bank transfer',
        referenceNo: 'NEFT-SBIN290192',
        lines: [
          {
            ledgerId: '90000000-0000-0000-0000-000000000005', // Purchase / Expense
            debit: '35000.00',
            credit: '0.00',
            narration: 'Machinery spares'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000002', // Bank SBI
            debit: '0.00',
            credit: '35000.00',
            narration: 'SBI Bank A/c'
          }
        ]
      });

      expect(voucher).toBeDefined();
      expect(voucher.voucherNumber).toMatch(/^PMNT\/2026-27\/\d{4}$/);
      expect(voucher.totalAmount).toBe('35000.00');
      expect(voucher.status).toBe('POSTED');
    });

    it('should reject unbalanced vouchers and throw BadRequestException with difference', async () => {
      // Debits: 50,000, Credits: 45,000 (Difference: 5,000)
      await expect(
        accountingService.postVoucher({
          companyId,
          financialYearId: fyId,
          voucherType: VoucherType.JOURNAL,
          voucherDate: '2026-06-15',
          narration: 'Unbalanced journal entry attempt',
          lines: [
            {
              ledgerId: '90000000-0000-0000-0000-000000000001',
              debit: '50000.00',
              credit: '0.00'
            },
            {
              ledgerId: '90000000-0000-0000-0000-000000000002',
              debit: '0.00',
              credit: '45000.00' // Out of balance by 5,000!
            }
          ]
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject vouchers with fewer than 2 lines', async () => {
      await expect(
        accountingService.postVoucher({
          companyId,
          financialYearId: fyId,
          voucherType: VoucherType.RECEIPT,
          voucherDate: '2026-06-15',
          lines: [
            {
              ledgerId: '90000000-0000-0000-0000-000000000001',
              debit: '50000.00',
              credit: '0.00'
            }
          ]
        })
      ).rejects.toThrow(/at least 2 posting lines/);
    });

    it('should reject lines with negative amounts', async () => {
      await expect(
        accountingService.postVoucher({
          companyId,
          financialYearId: fyId,
          voucherType: VoucherType.JOURNAL,
          voucherDate: '2026-06-15',
          lines: [
            {
              ledgerId: '90000000-0000-0000-0000-000000000001',
              debit: '-1000.00',
              credit: '0.00'
            },
            {
              ledgerId: '90000000-0000-0000-0000-000000000002',
              debit: '0.00',
              credit: '-1000.00'
            }
          ]
        })
      ).rejects.toThrow(/cannot be negative/);
    });
  });
});
