import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SalesService } from '../src/modules/sales/sales.service';
import { CompanyService } from '../src/modules/company/company.service';
import { PartyService } from '../src/modules/masters/party.service';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { InvoicePaymentStatus, PartyType } from '@quarrybooks/shared';

describe('Debtor Bill-by-Bill Ageing & Overdue Engine (Phase 5)', () => {
  let salesService: SalesService;

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockCustomer1Id = '00000000-0000-0000-0000-000000000010';
  const mockCustomer2Id = '00000000-0000-0000-0000-000000000011';
  const mockMaterial20mmId = '00000000-0000-0000-0000-000000000020';

  const mockUser = { id: 'usr-acct', username: 'accountant' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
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
              partyType: PartyType.CUSTOMER,
              name: id === mockCustomer1Id ? 'Sri Venkateswara Constructions' : 'Navayuga Road Projects',
              creditLimit: '1000000.00',
              creditDays: 30,
              currentBalance: '0.00'
            }))
          }
        },
        {
          provide: InventoryService,
          useValue: {}
        },
        {
          provide: AuditService,
          useValue: {
            logEvent: jest.fn()
          }
        }
      ]
    }).compile();

    salesService = module.get<SalesService>(SalesService);
  });

  it('should allocate receipt payment to specific invoice and update balance from UNPAID -> PARTIAL -> PAID', async () => {
    // Create an invoice for ₹ 21,000 (20 MT @ 1000 + 5% GST = 21,000)
    const inv = await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-05-10',
        customerPartyId: mockCustomer1Id,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        lines: [
          {
            materialId: mockMaterial20mmId,
            materialName: '20mm Aggregate',
            quantity: 20.0,
            unitRate: 1000.0,
            gstRatePercent: 5.0
          }
        ]
      },
      mockUser
    );

    expect(inv.balanceAmount).toEqual(21000.0);
    expect(inv.paymentStatus).toEqual(InvoicePaymentStatus.UNPAID);

    // Partial receipt payment of ₹ 10,000
    const [partiallyPaid] = await salesService.allocateReceiptToInvoices({
      companyId: mockCompanyId,
      receiptVoucherId: 'vch-rcpt-01',
      allocationDate: '2026-05-15',
      allocations: [{ invoiceId: inv.id, amount: 10000.0 }]
    });

    expect(partiallyPaid.paidAmount).toEqual(10000.0);
    expect(partiallyPaid.balanceAmount).toEqual(11000.0);
    expect(partiallyPaid.paymentStatus).toEqual(InvoicePaymentStatus.PARTIAL);

    // Remaining payment of ₹ 11,000
    const [fullyPaid] = await salesService.allocateReceiptToInvoices({
      companyId: mockCompanyId,
      receiptVoucherId: 'vch-rcpt-02',
      allocationDate: '2026-05-20',
      allocations: [{ invoiceId: inv.id, amount: 11000.0 }]
    });

    expect(fullyPaid.paidAmount).toEqual(21000.0);
    expect(fullyPaid.balanceAmount).toEqual(0.0);
    expect(fullyPaid.paymentStatus).toEqual(InvoicePaymentStatus.PAID);
  });

  it('should reject receipt allocation if allocated amount exceeds invoice remaining balance', async () => {
    const inv = await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-05-10',
        customerPartyId: mockCustomer1Id,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        lines: [
          {
            materialId: mockMaterial20mmId,
            materialName: '20mm Aggregate',
            quantity: 10.0,
            unitRate: 1000.0,
            gstRatePercent: 5.0
          }
        ]
      },
      mockUser
    );

    // Invoice total is ₹ 10,500. Attempting to allocate ₹ 15,000 should fail
    await expect(
      salesService.allocateReceiptToInvoices({
        companyId: mockCompanyId,
        receiptVoucherId: 'vch-rcpt-03',
        allocationDate: '2026-05-15',
        allocations: [{ invoiceId: inv.id, amount: 15000.0 }]
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('should categorize customer outstanding across 0-30, 31-60, 61-90, 90+ days ageing buckets and flag overdue alerts', async () => {
    // Reference as of date: 2026-06-30
    // Invoice 1: 2026-06-15 (15 days old => 0-30 days) - ₹ 10,500
    await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-06-15',
        customerPartyId: mockCustomer1Id,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        lines: [{ materialId: mockMaterial20mmId, materialName: '20mm', quantity: 10, unitRate: 1000, gstRatePercent: 5 }]
      },
      mockUser
    );

    // Invoice 2: 2026-05-15 (46 days old => 31-60 days) - ₹ 21,000 (Overdue beyond 30 credit days)
    await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-05-15',
        customerPartyId: mockCustomer1Id,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        lines: [{ materialId: mockMaterial20mmId, materialName: '20mm', quantity: 20, unitRate: 1000, gstRatePercent: 5 }]
      },
      mockUser
    );

    // Invoice 3: 2026-03-20 (102 days old => 90+ days) - ₹ 31,500
    await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-03-20',
        customerPartyId: mockCustomer2Id,
        customerName: 'Navayuga Road Projects',
        vehicleNumber: 'AP39TY9999',
        lines: [{ materialId: mockMaterial20mmId, materialName: '20mm', quantity: 30, unitRate: 1000, gstRatePercent: 5 }]
      },
      mockUser
    );

    const ageing = salesService.getDebtorAgeing(mockCompanyId, '2026-06-30');
    expect(ageing.length).toEqual(2);

    const cust1 = ageing.find(a => a.customerPartyId === mockCustomer1Id);
    expect(cust1).toBeDefined();
    expect(cust1?.bucket0To30).toEqual(10500.0);
    expect(cust1?.bucket31To60).toEqual(21000.0);
    expect(cust1?.totalOutstanding).toEqual(31500.0);
    expect(cust1?.isOverdue).toBe(true);

    const cust2 = ageing.find(a => a.customerPartyId === mockCustomer2Id);
    expect(cust2).toBeDefined();
    expect(cust2?.bucket90Plus).toEqual(31500.0);
    expect(cust2?.isOverdue).toBe(true);

    // Test overdue alerts
    const alerts = salesService.getOverdueAlerts(mockCompanyId);
    expect(alerts.length).toBeGreaterThanOrEqual(1);
  });
});
