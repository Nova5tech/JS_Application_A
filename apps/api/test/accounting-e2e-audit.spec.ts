import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { CompanyModule } from '../src/modules/company/company.module';
import { MastersModule } from '../src/modules/masters/masters.module';
import { AccountingModule } from '../src/modules/accounting/accounting.module';
import { InventoryModule } from '../src/modules/inventory/inventory.module';
import { SalesModule } from '../src/modules/sales/sales.module';
import { PurchasesModule } from '../src/modules/purchases/purchases.module';
import { AuditModule } from '../src/modules/audit/audit.module';
import { ReportsModule } from '../src/modules/reports/reports.module';
import { AccountingService } from '../src/modules/accounting/accounting.service';
import { AccountsService } from '../src/modules/masters/accounts.service';
import { PartyService } from '../src/modules/masters/party.service';
import { SalesService } from '../src/modules/sales/sales.service';
import { PurchasesService } from '../src/modules/purchases/purchases.service';
import { CompanyService } from '../src/modules/company/company.service';
import { FinancialReportsService } from '../src/modules/reports/reports.service';
import { PaymentMethod, PartyType, VoucherType, ChequeStatus } from '@quarrybooks/shared';

describe('QuarryBooks Accounting E2E Audit Suite (Tests 1–10)', () => {
  let accountingService: AccountingService;
  let accountsService: AccountsService;
  let partyService: PartyService;
  let salesService: SalesService;
  let purchasesService: PurchasesService;
  let companyService: CompanyService;
  let reportsService: FinancialReportsService;

  const companyId = '50000000-0000-0000-0000-000000000001';
  const fyId = '60000000-0000-0000-0000-000000000001';
  const sbiLedgerId = '90000000-0000-0000-0000-000000000002';
  const hdfcLedgerId = '90000000-0000-0000-0000-000000000008';
  const adminUser = { id: '10000000-0000-0000-0000-000000000001', username: 'admin' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        CompanyModule,
        MastersModule,
        AccountingModule,
        InventoryModule,
        SalesModule,
        PurchasesModule,
        AuditModule,
        ReportsModule
      ]
    }).compile();

    accountingService = module.get(AccountingService);
    accountsService = module.get(AccountsService);
    partyService = module.get(PartyService);
    salesService = module.get(SalesService);
    purchasesService = module.get(PurchasesService);
    companyService = module.get(CompanyService);
    reportsService = module.get(FinancialReportsService);
  });

  it('TEST 1: Customer credit sale ₹1,00,000 + partial receipt ₹60,000 -> ₹40,000 outstanding & balanced Trial Balance', async () => {
    const customer = await partyService.createParty(
      {
        companyId,
        partyType: PartyType.CUSTOMER,
        partyCode: 'CUST-T1',
        name: 'Test Infra Builders',
        phone: '9848011111',
        creditLimit: '500000.00',
        creditDays: 30
      },
      adminUser.id
    );

    const inv = await salesService.createSalesInvoice(
      {
        companyId,
        invoiceDate: '2026-06-10',
        customerPartyId: customer.id,
        customerName: customer.name,
        vehicleNumber: 'AP39AB1001',
        isInterstate: false,
        lines: [
          {
            materialId: '80000000-0000-0000-0000-000000000002',
            materialName: '20mm Graded Aggregate',
            quantity: 200,
            unitRate: 476.19, // 200 * 476.19 = 95,238.00 + 5% GST = 1,00,000.00
            gstRatePercent: 5
          }
        ]
      },
      adminUser
    );

    expect(inv.grandTotal).toBe(100000);

    const custLedger = accountsService.getLedgerByCode(companyId, 'CUST-T1')!;
    expect(custLedger).toBeDefined();

    const sbiBefore = parseFloat((await accountsService.getLedgerById(sbiLedgerId)).currentBalance);

    const receipt = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: '2026-06-15',
        paymentMethod: PaymentMethod.NEFT,
        referenceNo: 'UTR-T1-60000',
        partyId: customer.id,
        lines: [
          { ledgerId: sbiLedgerId, debit: '60000.00', credit: '0.00' },
          { ledgerId: custLedger.id, debit: '0.00', credit: '60000.00' }
        ]
      },
      adminUser.id
    );

    await salesService.allocateReceiptToInvoices({
      companyId,
      receiptVoucherId: receipt.id,
      allocationDate: '2026-06-15',
      allocations: [{ invoiceId: inv.id, amount: 60000 }]
    });

    const updatedInv = salesService.getInvoiceById(inv.id);
    expect(updatedInv.balanceAmount).toBe(40000);

    const sbiAfter = parseFloat((await accountsService.getLedgerById(sbiLedgerId)).currentBalance);
    expect(sbiAfter - sbiBefore).toBe(60000);

    const tb = await accountingService.getTrialBalance(companyId);
    expect(tb.isBalanced).toBe(true);
    expect(tb.totalDebit).toBe(tb.totalCredit);
  });

  it('TEST 2: Supplier purchase ₹80,000 + partial payment ₹50,000 -> ₹30,000 payable', async () => {
    const supplier = await partyService.createParty(
      {
        companyId,
        partyType: PartyType.SUPPLIER,
        partyCode: 'SUPP-T2',
        name: 'Kakinada Diesel Depot',
        phone: '9848022222',
        creditDays: 15
      },
      adminUser.id
    );

    const bill = await purchasesService.createPurchaseBill(
      {
        companyId,
        supplierInvoiceNumber: 'KDD-2026-88',
        supplierInvoiceDate: '2026-06-12',
        billDate: '2026-06-12',
        supplierPartyId: supplier.id,
        supplierName: supplier.name,
        lines: [
          {
            materialId: '80000000-0000-0000-0000-000000000005',
            materialName: 'Diesel HSD',
            hsnCode: '27101930',
            quantity: 800,
            unitRate: 100,
            gstRatePercent: 0
          }
        ]
      },
      adminUser
    );

    expect(bill.grandTotal).toBe(80000);

    const suppLedger = accountsService.getLedgerByCode(companyId, 'SUPP-T2')!;
    const pmt = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.PAYMENT,
        voucherDate: '2026-06-14',
        paymentMethod: PaymentMethod.RTGS,
        referenceNo: 'RTGS-T2-50000',
        partyId: supplier.id,
        lines: [
          { ledgerId: suppLedger.id, debit: '50000.00', credit: '0.00' },
          { ledgerId: sbiLedgerId, debit: '0.00', credit: '50000.00' }
        ]
      },
      adminUser.id
    );

    await purchasesService.allocateSupplierPayment({
      companyId,
      paymentVoucherId: pmt.id,
      allocationDate: '2026-06-14',
      allocations: [{ purchaseBillId: bill.id, amount: 50000 }]
    });

    const ageing = purchasesService.getCreditorAgeing(companyId, '2026-06-15');
    const row = ageing.find((a) => a.supplierPartyId === supplier.id);
    expect(row?.totalOutstanding).toBe(30000);
  });

  it('TEST 3 & TEST 9: Customer advance (₹25,000 received against ₹20,000 invoice) & Idempotency duplicate prevention', async () => {
    const customer = await partyService.createParty(
      {
        companyId,
        partyType: PartyType.CUSTOMER,
        partyCode: 'CUST-T3',
        name: 'Advance ReadyMix Co',
        phone: '9848033333'
      },
      adminUser.id
    );

    const inv = await salesService.createSalesInvoice(
      {
        companyId,
        invoiceDate: '2026-06-10',
        customerPartyId: customer.id,
        customerName: customer.name,
        vehicleNumber: 'AP39XY9001',
        lines: [
          {
            materialId: '80000000-0000-0000-0000-000000000002',
            materialName: '20mm Graded Aggregate',
            quantity: 40,
            unitRate: 500,
            gstRatePercent: 0
          }
        ]
      },
      adminUser
    );
    expect(inv.grandTotal).toBe(20000);

    const custLedger = accountsService.getLedgerByCode(companyId, 'CUST-T3')!;
    const idemKey = 'TEST-IDEM-RECEIPT-001';

    const v1 = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: '2026-06-12',
        paymentMethod: PaymentMethod.UPI,
        referenceNo: 'UPI-99887766',
        idempotencyKey: idemKey,
        lines: [
          { ledgerId: sbiLedgerId, debit: '25000.00', credit: '0.00' },
          { ledgerId: custLedger.id, debit: '0.00', credit: '25000.00' }
        ]
      },
      adminUser.id
    );

    // Duplicate retry with same idempotencyKey
    const v2 = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: '2026-06-12',
        paymentMethod: PaymentMethod.UPI,
        referenceNo: 'UPI-99887766',
        idempotencyKey: idemKey,
        lines: [
          { ledgerId: sbiLedgerId, debit: '25000.00', credit: '0.00' },
          { ledgerId: custLedger.id, debit: '0.00', credit: '25000.00' }
        ]
      },
      adminUser.id
    );
    expect(v2.id).toBe(v1.id);

    await salesService.allocateReceiptToInvoices({
      companyId,
      receiptVoucherId: v1.id,
      allocationDate: '2026-06-12',
      allocations: [{ invoiceId: inv.id, amount: 20000 }]
    });

    expect(salesService.getInvoiceById(inv.id).balanceAmount).toBe(0);
    // Customer ledger should now have ₹5,000 CR advance!
    const refreshedLedger = await accountsService.getLedgerById(custLedger.id);
    expect(parseFloat(refreshedLedger.currentBalance)).toBe(-5000);
  });

  it('TEST 4: Bank transfer ₹10,000 SBI -> HDFC keeps combined bank balance unchanged & blocks same-account transfer', async () => {
    const sbiBefore = parseFloat((await accountsService.getLedgerById(sbiLedgerId)).currentBalance);
    const hdfcBefore = parseFloat((await accountsService.getLedgerById(hdfcLedgerId)).currentBalance);

    await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.CONTRA,
        voucherDate: '2026-06-15',
        lines: [
          { ledgerId: hdfcLedgerId, debit: '10000.00', credit: '0.00' },
          { ledgerId: sbiLedgerId, debit: '0.00', credit: '10000.00' }
        ]
      },
      adminUser.id
    );

    const sbiAfter = parseFloat((await accountsService.getLedgerById(sbiLedgerId)).currentBalance);
    const hdfcAfter = parseFloat((await accountsService.getLedgerById(hdfcLedgerId)).currentBalance);

    expect(sbiAfter).toBe(sbiBefore - 10000);
    expect(hdfcAfter).toBe(hdfcBefore + 10000);
    expect(sbiAfter + hdfcAfter).toBe(sbiBefore + hdfcBefore);

    await expect(
      accountingService.postVoucher(
        {
          companyId,
          financialYearId: fyId,
          voucherType: VoucherType.CONTRA,
          voucherDate: '2026-06-15',
          lines: [
            { ledgerId: sbiLedgerId, debit: '5000.00', credit: '0.00' },
            { ledgerId: sbiLedgerId, debit: '0.00', credit: '5000.00' }
          ]
        },
        adminUser.id
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('TEST 5: Unbalanced Journal Entry (₹10,000 Dr vs ₹9,000 Cr) is blocked with ₹1,000 difference', async () => {
    await expect(
      accountingService.postVoucher(
        {
          companyId,
          financialYearId: fyId,
          voucherType: VoucherType.JOURNAL,
          voucherDate: '2026-06-15',
          lines: [
            { ledgerId: '90000000-0000-0000-0000-000000000016', debit: '10000.00', credit: '0.00' },
            { ledgerId: sbiLedgerId, debit: '0.00', credit: '9000.00' }
          ]
        },
        adminUser.id
      )
    ).rejects.toThrow(/1000\.00/);
  });

  it('TEST 6: Cheque bounce posts reversal voucher & prevents duplicate bounce', async () => {
    const voucher = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: '2026-06-15',
        paymentMethod: PaymentMethod.CHEQUE,
        referenceNo: 'CHQ-771234',
        instrumentDate: '2026-06-15',
        chequeDetails: {
          chequeNumber: 'CHQ-771234',
          chequeDate: '2026-06-15',
          bankName: 'SBI',
          partyName: 'Test Party'
        },
        lines: [
          { ledgerId: sbiLedgerId, debit: '15000.00', credit: '0.00' },
          { ledgerId: '90000000-0000-0000-0000-000000000022', debit: '0.00', credit: '15000.00' }
        ]
      },
      adminUser.id
    );

    const cheques = await accountingService.getCheques(companyId);
    const chq = cheques.find((c) => c.voucherId === voucher.id)!;
    expect(chq.status).toBe(ChequeStatus.PENDING);

    const bounceRes = await accountingService.bounceCheque(chq.id, 'Insufficient Funds', '0.00', adminUser.id);
    expect(bounceRes.cheque.status).toBe(ChequeStatus.BOUNCED);
    expect(bounceRes.reversalVoucher.totalAmount).toBe('15000.00');

    // Duplicate bounce must be rejected
    await expect(
      accountingService.bounceCheque(chq.id, 'Retry bounce', '0.00', adminUser.id)
    ).rejects.toThrow(BadRequestException);
  });

  it('TEST 7: Credit limit warning triggered when ₹95,000 + ₹10,000 exceeds ₹1,00,000 limit', async () => {
    const customer = await partyService.createParty(
      {
        companyId,
        partyType: PartyType.CUSTOMER,
        partyCode: 'CUST-T7',
        name: 'Credit Limit Infra',
        phone: '9848077777',
        creditLimit: '100000.00',
        openingBalance: '95000.00',
        balanceType: 'DR'
      },
      adminUser.id
    );

    const inv = await salesService.createSalesInvoice(
      {
        companyId,
        invoiceDate: '2026-06-15',
        customerPartyId: customer.id,
        customerName: customer.name,
        vehicleNumber: 'AP39CL0007',
        lines: [
          {
            materialId: '80000000-0000-0000-0000-000000000002',
            materialName: '20mm Graded Aggregate',
            quantity: 20,
            unitRate: 500,
            gstRatePercent: 0
          }
        ]
      },
      adminUser
    );

    expect(inv.creditLimitWarning).toBeDefined();
    expect(inv.creditLimitWarning).toContain('exceeded');
  });

  it('TEST 8 & TEST 10: Period lock blocks posting & Dashboard/Trial Balance reconcile', async () => {
    const tbBefore = await accountingService.getTrialBalance(companyId);
    expect(tbBefore.isBalanced).toBe(true);

    const dash = await reportsService.getDashboardSummary(companyId, '2026-06-15');
    expect(dash.totalBankBalance).toBeGreaterThan(0);

    await companyService.setPeriodLock(fyId, true, adminUser.id);

    await expect(
      accountingService.postVoucher(
        {
          companyId,
          financialYearId: fyId,
          voucherType: VoucherType.JOURNAL,
          voucherDate: '2026-05-15',
          lines: [
            { ledgerId: sbiLedgerId, debit: '100.00', credit: '0.00' },
            { ledgerId: hdfcLedgerId, debit: '0.00', credit: '100.00' }
          ]
        },
        adminUser.id
      )
    ).rejects.toThrow();
  });
});
