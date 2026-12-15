import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PurchasesService } from '../src/modules/purchases/purchases.service';
import { CompanyService } from '../src/modules/company/company.service';
import { PartyService } from '../src/modules/masters/party.service';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { SalesService } from '../src/modules/sales/sales.service';
import { PartyType } from '@quarrybooks/shared';

describe('Creditor Ageing & Due-This-Week Cashflow Planner (Phase 6)', () => {
  let purchasesService: PurchasesService;

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockSupplier1Id = '00000000-0000-0000-0000-000000000010';
  const mockSupplier2Id = '00000000-0000-0000-0000-000000000011';
  const mockSparesId = '00000000-0000-0000-0000-000000000020';

  const mockUser = { id: 'usr-pur', username: 'purchasing_head' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PurchasesService,
        {
          provide: CompanyService,
          useValue: {
            assertDateNotInLockedPeriod: jest.fn()
          }
        },
        {
          provide: PartyService,
          useValue: {
            getPartyById: jest.fn().mockImplementation((id) => ({
              id,
              companyId: mockCompanyId,
              partyType: PartyType.SUPPLIER,
              name: id === mockSupplier1Id ? 'L&T Crusher Spares' : 'Bharat Petroleum',
              creditLimit: '500000.00',
              creditDays: 30,
              currentBalance: '0.00'
            }))
          }
        },
        {
          provide: InventoryService,
          useValue: {
            getOrCreateStockBalance: jest.fn().mockReturnValue({ currentStock: '100.00', lastUpdatedAt: '' })
          }
        },
        {
          provide: AuditService,
          useValue: {
            logEvent: jest.fn()
          }
        },
        {
          provide: SalesService,
          useValue: {
            getInvoices: jest.fn().mockReturnValue([])
          }
        }
      ]
    }).compile();

    purchasesService = module.get<PurchasesService>(PurchasesService);
  });

  it('should allocate supplier payment and update purchase bill balance from UNPAID -> PARTIAL -> PAID', async () => {
    // Bill for ₹ 50,000 + 18% GST (₹ 9,000) = ₹ 59,000
    const bill = await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'INV-LT-1092',
        supplierInvoiceDate: '2026-05-01',
        billDate: '2026-05-01',
        supplierPartyId: mockSupplier1Id,
        supplierName: 'L&T Crusher Spares',
        lines: [
          {
            materialId: mockSparesId,
            materialName: 'Cone Crusher Mantle Liner',
            hsnCode: '84749000',
            quantity: 1,
            unitRate: 50000.0,
            gstRatePercent: 18.0
          }
        ]
      },
      mockUser
    );

    expect(bill.balanceAmount).toEqual(59000.0);
    expect(bill.paymentStatus).toEqual('UNPAID');

    // Partial bank payment allocation of ₹ 30,000
    const [partiallyPaid] = await purchasesService.allocateSupplierPayment({
      companyId: mockCompanyId,
      paymentVoucherId: 'vch-pmnt-001',
      allocationDate: '2026-05-10',
      allocations: [{ purchaseBillId: bill.id, amount: 30000.0 }]
    });

    expect(partiallyPaid.paidAmount).toEqual(30000.0);
    expect(partiallyPaid.balanceAmount).toEqual(29000.0);
    expect(partiallyPaid.paymentStatus).toEqual('PARTIAL');

    // Settle remaining balance ₹ 29,000
    const [fullyPaid] = await purchasesService.allocateSupplierPayment({
      companyId: mockCompanyId,
      paymentVoucherId: 'vch-pmnt-002',
      allocationDate: '2026-05-20',
      allocations: [{ purchaseBillId: bill.id, amount: 29000.0 }]
    });

    expect(fullyPaid.paidAmount).toEqual(59000.0);
    expect(fullyPaid.balanceAmount).toEqual(0.0);
    expect(fullyPaid.paymentStatus).toEqual('PAID');
  });

  it('should reject payment allocation exceeding the remaining balance on the purchase bill', async () => {
    const bill = await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'INV-LT-999',
        supplierInvoiceDate: '2026-05-01',
        billDate: '2026-05-01',
        supplierPartyId: mockSupplier1Id,
        supplierName: 'L&T Crusher Spares',
        lines: [
          {
            materialId: mockSparesId,
            materialName: 'Jaw Plates',
            hsnCode: '84749000',
            quantity: 1,
            unitRate: 10000.0,
            gstRatePercent: 18.0
          }
        ]
      },
      mockUser
    );

    // Bill total is ₹ 11,800. Trying to allocate ₹ 15,000 should fail
    await expect(
      purchasesService.allocateSupplierPayment({
        companyId: mockCompanyId,
        paymentVoucherId: 'vch-pmnt-err',
        allocationDate: '2026-05-05',
        allocations: [{ purchaseBillId: bill.id, amount: 15000.0 }]
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('should calculate creditor ageing and due-this-week cashflow planner items', async () => {
    // Bill 1: Due in 3 days (within current week)
    await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'BILL-WEEK-1',
        supplierInvoiceDate: '2026-05-18',
        billDate: '2026-05-18',
        creditDays: 5, // Due 2026-05-23
        supplierPartyId: mockSupplier1Id,
        supplierName: 'L&T Crusher Spares',
        lines: [{ materialId: mockSparesId, materialName: 'Parts', hsnCode: '84749000', quantity: 1, unitRate: 20000, gstRatePercent: 18 }]
      },
      mockUser
    );

    // Bill 2: 45 days old (Overdue bucket)
    await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'BILL-OLD-2',
        supplierInvoiceDate: '2026-04-05',
        billDate: '2026-04-05',
        creditDays: 30, // Due 2026-05-05
        supplierPartyId: mockSupplier2Id,
        supplierName: 'Bharat Petroleum',
        lines: [{ materialId: mockSparesId, materialName: 'Lube', hsnCode: '27101930', quantity: 1, unitRate: 15000, gstRatePercent: 18 }]
      },
      mockUser
    );

    const ageing = purchasesService.getCreditorAgeing(mockCompanyId, '2026-05-20');
    expect(ageing.length).toEqual(2);

    const dueThisWeek = purchasesService.getDueThisWeek(mockCompanyId, '2026-05-20');
    expect(dueThisWeek.length).toBeGreaterThanOrEqual(1);
    expect(dueThisWeek[0].daysRemaining).toBeLessThanOrEqual(7);
  });
});
