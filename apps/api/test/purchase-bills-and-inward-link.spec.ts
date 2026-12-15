import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PurchasesService } from '../src/modules/purchases/purchases.service';
import { CompanyService } from '../src/modules/company/company.service';
import { PartyService } from '../src/modules/masters/party.service';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { SalesService } from '../src/modules/sales/sales.service';
import { PartyType } from '@quarrybooks/shared';

describe('Purchase Bills & Inward Linkage Engine (Phase 6)', () => {
  let purchasesService: PurchasesService;
  let mockFuelRecord: { currentStock: string; lastUpdatedAt: string };

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockSupplierId = '00000000-0000-0000-0000-000000000010';
  const mockRawBoulderId = '00000000-0000-0000-0000-000000000020';
  const mockDieselId = '00000000-0000-0000-0000-000000000030';

  const mockUser = { id: 'usr-pur', username: 'purchase_clerk' };

  beforeEach(async () => {
    mockFuelRecord = {
      currentStock: '2000.00',
      lastUpdatedAt: new Date().toISOString()
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PurchasesService,
        {
          provide: CompanyService,
          useValue: {
            assertDateNotInLockedPeriod: jest.fn().mockImplementation((_companyId, date) => {
              if (date < '2026-04-01') {
                throw new BadRequestException('Transaction date falls within a locked financial period');
              }
            })
          }
        },
        {
          provide: PartyService,
          useValue: {
            getPartyById: jest.fn().mockResolvedValue({
              id: mockSupplierId,
              companyId: mockCompanyId,
              partyType: PartyType.SUPPLIER,
              name: 'Indian Oil Corporation Depot',
              gstin: '37AAACI1234A1Z1',
              creditLimit: '1000000.00',
              creditDays: 15,
              currentBalance: '0.00'
            })
          }
        },
        {
          provide: InventoryService,
          useValue: {
            getOrCreateStockBalance: jest.fn().mockReturnValue(mockFuelRecord)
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

  it('should create purchase bill for raw boulders linked to an inward weighbridge slip and compute GST ITC', async () => {
    // 50 MT raw boulders @ ₹ 250/MT = ₹ 12,500.00
    // CGST 2.5% = ₹ 312.50, SGST 2.5% = ₹ 312.50
    // Total Tax = ₹ 625.00, Grand Total = ₹ 13,125.00
    const bill = await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'INV-PIT-8891',
        supplierInvoiceDate: '2026-05-10',
        billDate: '2026-05-12',
        supplierPartyId: mockSupplierId,
        supplierName: 'Pit Quarry Lease 4',
        inwardSlipId: 'inw-slip-001',
        lines: [
          {
            materialId: mockRawBoulderId,
            materialName: 'Raw Stone Boulders',
            hsnCode: '25171010',
            quantity: 50.0,
            unitRate: 250.0,
            gstRatePercent: 5.0
          }
        ]
      },
      mockUser
    );

    expect(bill.subtotalTaxable).toEqual(12500.0);
    expect(bill.cgstAmount).toEqual(312.5);
    expect(bill.sgstAmount).toEqual(312.5);
    expect(bill.totalTaxAmount).toEqual(625.0);
    expect(bill.grandTotal).toEqual(13125.0);
    expect(bill.inwardSlipId).toEqual('inw-slip-001');
    expect(bill.billNumber).toMatch(/^PUR\/26-27\/\d{4}$/);
    expect(bill.dueDate).toEqual('2026-05-27'); // 15 days credit
  });

  it('should create direct diesel tanker purchase bill and increment diesel storage tank inventory', async () => {
    // Tanker of 5,000 Litres of HSD Diesel @ ₹ 85/L = ₹ 4,25,000.00
    // Intra-state purchase: 0% GST (or applicable rate)
    const bill = await purchasesService.createPurchaseBill(
      {
        companyId: mockCompanyId,
        supplierInvoiceNumber: 'IOCL-DIS-9921',
        supplierInvoiceDate: '2026-05-14',
        billDate: '2026-05-14',
        supplierPartyId: mockSupplierId,
        supplierName: 'Indian Oil Corporation Depot',
        lines: [
          {
            materialId: mockDieselId,
            materialName: 'Diesel HSD Tanker',
            hsnCode: '27101930',
            quantity: 5000.0,
            uom: 'Litre',
            unitRate: 85.0,
            gstRatePercent: 0.0
          }
        ]
      },
      mockUser
    );

    expect(bill.subtotalTaxable).toEqual(425000.0);
    expect(bill.grandTotal).toEqual(425000.0);

    // Verify diesel stockpile balance was incremented: 2000 + 5000 = 7000 L
    expect(mockFuelRecord.currentStock).toEqual('7000.00');
  });

  it('should reject purchase bill dated in a locked financial period', async () => {
    await expect(
      purchasesService.createPurchaseBill(
        {
          companyId: mockCompanyId,
          supplierInvoiceNumber: 'OLD-INV',
          supplierInvoiceDate: '2026-03-25',
          billDate: '2026-03-25', // Locked period
          supplierPartyId: mockSupplierId,
          supplierName: 'Indian Oil Corporation Depot',
          lines: [
            {
              materialId: mockDieselId,
              materialName: 'Diesel HSD Tanker',
              hsnCode: '27101930',
              quantity: 500.0,
              unitRate: 85.0,
              gstRatePercent: 0.0
            }
          ]
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });
});
