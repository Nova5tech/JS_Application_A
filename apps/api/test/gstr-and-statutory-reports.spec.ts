import { Test, TestingModule } from '@nestjs/testing';
import { PurchasesService } from '../src/modules/purchases/purchases.service';
import { CompanyService } from '../src/modules/company/company.service';
import { PartyService } from '../src/modules/masters/party.service';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { SalesService } from '../src/modules/sales/sales.service';
import { PartyType, SalesInvoiceDto } from '@quarrybooks/shared';

describe('GSTR-1, GSTR-3B & Statutory Tax Reports Engine (Phase 6)', () => {
  let purchasesService: PurchasesService;
  let mockSalesInvoices: SalesInvoiceDto[] = [];

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockSupplierId = '00000000-0000-0000-0000-000000000010';
  const mockSparesId = '00000000-0000-0000-0000-000000000020';

  const mockUser = { id: 'usr-tax', username: 'statutory_accountant' };

  beforeEach(async () => {
    // Seed 2 mock sales invoices in SalesService:
    // Inv 1: Taxable 100,000, CGST 2,500, SGST 2,500 (intra-state AP)
    // Inv 2: Taxable 50,000, IGST 2,500 (inter-state Telangana)
    mockSalesInvoices = [
      {
        id: 'inv-1',
        companyId: mockCompanyId,
        invoiceNumber: 'INV/26-27/0001',
        invoiceDate: '2026-05-10',
        dueDate: '2026-06-10',
        customerPartyId: 'c-1',
        customerName: 'Sri Venkateswara Constructions',
        customerGstin: '37AAAAJ1234A1Z5',
        placeOfSupply: '37-Andhra Pradesh',
        isInterstate: false,
        vehicleNumber: 'AP39TY1234',
        subtotalTaxable: 100000.0,
        cgstAmount: 2500.0,
        sgstAmount: 2500.0,
        igstAmount: 0.0,
        totalTaxAmount: 5000.0,
        roundOff: 0.0,
        grandTotal: 105000.0,
        paidAmount: 0.0,
        balanceAmount: 105000.0,
        paymentStatus: 'UNPAID' as any,
        creditDays: 30,
        status: 'POSTED',
        lines: [
          {
            materialId: 'm-1',
            materialName: '20mm Aggregate',
            hsnCode: '25171010',
            quantity: 200.0,
            uom: 'Tonne',
            unitRate: 500.0,
            taxableAmount: 100000.0,
            cgstRate: 2.5,
            cgstAmount: 2500.0,
            sgstRate: 2.5,
            sgstAmount: 2500.0,
            igstRate: 0.0,
            igstAmount: 0.0,
            totalAmount: 105000.0
          }
        ],
        createdAt: '2026-05-10T10:00:00Z'
      },
      {
        id: 'inv-2',
        companyId: mockCompanyId,
        invoiceNumber: 'INV/26-27/0002',
        invoiceDate: '2026-05-15',
        dueDate: '2026-06-15',
        customerPartyId: 'c-2',
        customerName: 'Hyderabad Metro Rail Contractor',
        customerGstin: '36BBBBK5678B2Z1',
        placeOfSupply: '36-Telangana',
        isInterstate: true,
        vehicleNumber: 'TS09UB5555',
        subtotalTaxable: 50000.0,
        cgstAmount: 0.0,
        sgstAmount: 0.0,
        igstAmount: 2500.0,
        totalTaxAmount: 2500.0,
        roundOff: 0.0,
        grandTotal: 52500.0,
        paidAmount: 0.0,
        balanceAmount: 52500.0,
        paymentStatus: 'UNPAID' as any,
        creditDays: 30,
        status: 'POSTED',
        lines: [
          {
            materialId: 'm-2',
            materialName: 'M-Sand (Zone II)',
            hsnCode: '25171020',
            quantity: 100.0,
            uom: 'Tonne',
            unitRate: 500.0,
            taxableAmount: 50000.0,
            cgstRate: 0.0,
            cgstAmount: 0.0,
            sgstRate: 0.0,
            sgstAmount: 0.0,
            igstRate: 5.0,
            igstAmount: 2500.0,
            totalAmount: 52500.0
          }
        ],
        createdAt: '2026-05-15T12:00:00Z'
      }
    ];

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
            getPartyById: jest.fn().mockResolvedValue({
              id: mockSupplierId,
              companyId: mockCompanyId,
              partyType: PartyType.SUPPLIER,
              name: 'L&T Crusher Spares',
              gstin: '37AAACL9999L1Z8',
              creditLimit: '500000.00',
              creditDays: 30,
              currentBalance: '0.00'
            })
          }
        },
        {
          provide: InventoryService,
          useValue: {
            getOrCreateStockBalance: jest.fn().mockReturnValue({ currentStock: '0.00', lastUpdatedAt: '' })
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
            getInvoices: jest.fn().mockImplementation(() => mockSalesInvoices)
          }
        }
      ]
    }).compile();

    purchasesService = module.get<PurchasesService>(PurchasesService);
  });

  it('should compile GSTR-1 register reconciling with posted sales invoices', () => {
    const gstr1 = purchasesService.getGstr1Summary(mockCompanyId, '2026-05-01', '2026-05-31');

    expect(gstr1.totalB2BCount).toEqual(2);
    expect(gstr1.totalTaxableValue).toEqual(150000.0);
    expect(gstr1.totalCgst).toEqual(2500.0);
    expect(gstr1.totalSgst).toEqual(2500.0);
    expect(gstr1.totalIgst).toEqual(2500.0);
    expect(gstr1.totalInvoiceValue).toEqual(157500.0);
  });

  it('should compute GSTR-3B return: outward tax liability minus eligible inward ITC equals net cash payable', async () => {
    // Post a purchase bill for machinery spares in May 2026:
    // Taxable: ₹ 20,000, 18% GST (CGST 1,800, SGST 1,800) => Total ITC = ₹ 3,600
    await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'INV-LT-7711',
        supplierInvoiceDate: '2026-05-12',
        billDate: '2026-05-12',
        supplierPartyId: mockSupplierId,
        supplierName: 'L&T Crusher Spares',
        lines: [
          {
            materialId: mockSparesId,
            materialName: 'Jaw Crusher Plate',
            hsnCode: '84749000',
            quantity: 1,
            unitRate: 20000.0,
            gstRatePercent: 18.0
          }
        ]
      },
      mockUser
    );

    const gstr3b = purchasesService.getGstr3bSummary(mockCompanyId, '2026-05-01', '2026-05-31');

    // Outward Tax Liability: CGST 2,500, SGST 2,500, IGST 2,500 = ₹ 7,500
    expect(gstr3b.outwardTaxableSupplies.totalTax).toEqual(7500.0);
    expect(gstr3b.outwardTaxableSupplies.cgst).toEqual(2500.0);
    expect(gstr3b.outwardTaxableSupplies.sgst).toEqual(2500.0);
    expect(gstr3b.outwardTaxableSupplies.igst).toEqual(2500.0);

    // Eligible ITC: CGST 1,800, SGST 1,800, IGST 0 = ₹ 3,600
    expect(gstr3b.eligibleItcInwardSupplies.totalItc).toEqual(3600.0);
    expect(gstr3b.eligibleItcInwardSupplies.cgst).toEqual(1800.0);
    expect(gstr3b.eligibleItcInwardSupplies.sgst).toEqual(1800.0);

    // Net Cash Payable:
    // Net CGST = 2500 - 1800 = ₹ 700
    // Net SGST = 2500 - 1800 = ₹ 700
    // Net IGST = 2500 - 0 = ₹ 2,500
    // Total Net Payable = 700 + 700 + 2500 = ₹ 3,900
    expect(gstr3b.netTaxPayableInCash.cgst).toEqual(700.0);
    expect(gstr3b.netTaxPayableInCash.sgst).toEqual(700.0);
    expect(gstr3b.netTaxPayableInCash.igst).toEqual(2500.0);
    expect(gstr3b.netTaxPayableInCash.totalNetPayable).toEqual(3900.0);
  });

  it('should compile HSN summary grouped by HSN code', () => {
    const hsn = purchasesService.getHsnSummary(mockCompanyId, '2026-05-01', '2026-05-31');

    expect(hsn.lines.length).toEqual(2);
    const agg20mm = hsn.lines.find(l => l.hsnCode === '25171010');
    expect(agg20mm).toBeDefined();
    expect(agg20mm?.totalQuantity).toEqual(200.0);
    expect(agg20mm?.totalTaxableValue).toEqual(100000.0);

    const msand = hsn.lines.find(l => l.hsnCode === '25171020');
    expect(msand).toBeDefined();
    expect(msand?.totalQuantity).toEqual(100.0);
    expect(msand?.totalTaxableValue).toEqual(50000.0);

    expect(hsn.grandTaxableValue).toEqual(150000.0);
    expect(hsn.grandTaxAmount).toEqual(7500.0);
  });
});
