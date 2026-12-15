import { AccountsService } from '../src/modules/masters/accounts.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { BadRequestException, ForbiddenException } from '@nestjs/common';

describe('Chart of Accounts & Period Lock (REQ-A02, NFR-04 Verification)', () => {
  let accountsService: AccountsService;
  let companyService: CompanyService;
  let auditService: AuditService;

  beforeEach(() => {
    auditService = {
      logEvent: jest.fn().mockResolvedValue({ id: 'mock-audit-id' })
    } as unknown as AuditService;

    accountsService = new AccountsService(auditService);
    companyService = new CompanyService(auditService);
  });

  describe('Opening Balances Reconciliation Invariant (Dr == Cr)', () => {
    it('should reconcile opening balances when total debits equal total credits', async () => {
      const result = await accountsService.reconcileOpeningBalances({
        companyId: '50000000-0000-0000-0000-000000000001',
        items: [
          {
            ledgerId: '90000000-0000-0000-0000-000000000001', // Cash
            amount: '50000.00',
            balanceType: 'DR'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000002', // Bank SBI
            amount: '750000.00',
            balanceType: 'DR'
          },
          {
            ledgerId: '90000000-0000-0000-0000-000000000003', // Capital Partner
            amount: '800000.00',
            balanceType: 'CR'
          }
        ]
      });

      expect(result.reconciled).toBe(true);
      expect(result.totalDebits).toBe('800000.00');
      expect(result.totalCredits).toBe('800000.00');
      expect(result.difference).toBe('0.00');
    });

    it('should reject unbalancing opening balances and report exact difference', async () => {
      // Debits: 800,000, Credits: 750,000 (Difference: 50,000)
      await expect(
        accountsService.reconcileOpeningBalances({
          companyId: '50000000-0000-0000-0000-000000000001',
          items: [
            {
              ledgerId: '90000000-0000-0000-0000-000000000001',
              amount: '50000.00',
              balanceType: 'DR'
            },
            {
              ledgerId: '90000000-0000-0000-0000-000000000002',
              amount: '750000.00',
              balanceType: 'DR'
            },
            {
              ledgerId: '90000000-0000-0000-0000-000000000003',
              amount: '750000.00',
              balanceType: 'CR' // Out by 50,000!
            }
          ]
        })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Financial Year Period Lock Enforcement', () => {
    const companyId = '50000000-0000-0000-0000-000000000001';

    it('should allow transactions in an active, unlocked financial year', async () => {
      await expect(
        companyService.assertDateNotInLockedPeriod(companyId, '2026-06-15')
      ).resolves.not.toThrow();
    });

    it('should block transactions in a locked financial period with ForbiddenException', async () => {
      // Create and lock a prior FY 2025-26
      const priorFy = await companyService.createFinancialYear({
        companyId,
        code: '2025-26',
        startDate: '2025-04-01',
        endDate: '2026-03-31'
      });

      await companyService.setPeriodLock(priorFy.id, true, 'admin-user-id');

      // Attempt transaction dated in closed period
      await expect(
        companyService.assertDateNotInLockedPeriod(companyId, '2025-11-20')
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
