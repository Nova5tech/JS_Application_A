import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SalesService } from '../src/modules/sales/sales.service';
import { CompanyService } from '../src/modules/company/company.service';
import { PartyService } from '../src/modules/masters/party.service';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { PartyType } from '@quarrybooks/shared';

describe('GST Sales Invoicing & Tax Engine (Phase 5)', () => {
  let salesService: SalesService;

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockCustomerId = '00000000-0000-0000-0000-000000000010';
  const mockMaterial20mmId = '00000000-0000-0000-0000-000000000020';
  const mockMaterialDustId = '00000000-0000-0000-0000-000000000021';

  const mockUser = { id: 'usr-billing', username: 'billing_operator' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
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
              id: mockCustomerId,
              companyId: mockCompanyId,
              partyType: PartyType.CUSTOMER,
              partyCode: 'CUST-001',
              name: 'Sri Venkateswara Constructions',
              gstin: '37AAAAJ1234A1Z5',
              creditLimit: '500000.00',
              creditDays: 30,
              currentBalance: '480000.00' // Already has 4.8L outstanding
            })
          }
        },
        {
          provide: InventoryService,
          useValue: {
            getOrCreateStockBalance: jest.fn()
          }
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

  it('should calculate intra-state GST correctly (CGST 2.5% + SGST 2.5% on 5% aggregate rate)', async () => {
    // 40 MT of 20mm aggregate at ₹ 450/MT = ₹ 18,000.00 taxable
    // CGST @ 2.5% = ₹ 450.00, SGST @ 2.5% = ₹ 450.00
    // Grand Total = ₹ 18,900.00
    const inv = await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-05-15',
        customerPartyId: mockCustomerId,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        driverName: 'Ramu',
        destinationSite: 'NH-16 Flyover Bridge Project',
        isInterstate: false,
        lines: [
          {
            materialId: mockMaterial20mmId,
            materialName: '20mm Aggregate',
            hsnCode: '25171010',
            quantity: 40.0,
            unitRate: 450.0,
            gstRatePercent: 5.0
          }
        ]
      },
      mockUser
    );

    expect(inv.subtotalTaxable).toEqual(18000.0);
    expect(inv.cgstAmount).toEqual(450.0);
    expect(inv.sgstAmount).toEqual(450.0);
    expect(inv.igstAmount).toEqual(0.0);
    expect(inv.totalTaxAmount).toEqual(900.0);
    expect(inv.grandTotal).toEqual(18900.0);
    expect(inv.invoiceNumber).toMatch(/^INV\/26-27\/\d{4}$/);
    expect(inv.dueDate).toEqual('2026-06-14'); // 30 days credit
  });

  it('should calculate inter-state GST correctly (100% IGST 5% on aggregate)', async () => {
    // 50 MT of Stone Dust at ₹ 300/MT = ₹ 15,000.00 taxable
    // IGST @ 5% = ₹ 750.00
    // Grand Total = ₹ 15,750.00
    const inv = await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-05-16',
        customerPartyId: mockCustomerId,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'TS08UB9999',
        destinationSite: 'Hyderabad ORR Expansion',
        isInterstate: true,
        placeOfSupply: '36-Telangana',
        lines: [
          {
            materialId: mockMaterialDustId,
            materialName: 'Stone Dust',
            hsnCode: '25171010',
            quantity: 50.0,
            unitRate: 300.0,
            gstRatePercent: 5.0
          }
        ]
      },
      mockUser
    );

    expect(inv.subtotalTaxable).toEqual(15000.0);
    expect(inv.cgstAmount).toEqual(0.0);
    expect(inv.sgstAmount).toEqual(0.0);
    expect(inv.igstAmount).toEqual(750.0);
    expect(inv.totalTaxAmount).toEqual(750.0);
    expect(inv.grandTotal).toEqual(15750.0);
  });

  it('should flag credit limit warning when invoice amount pushes total customer balance over credit limit', async () => {
    // Customer has credit limit 500,000 and current balance 480,000.
    // Invoice for ₹ 31,500 pushes total exposure to 511,500 (> 500,000)
    const inv = await salesService.createSalesInvoice(
      {
        companyId: mockCompanyId,
        invoiceDate: '2026-05-18',
        customerPartyId: mockCustomerId,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1234',
        lines: [
          {
            materialId: mockMaterial20mmId,
            materialName: '20mm Aggregate',
            quantity: 60.0,
            unitRate: 500.0,
            gstRatePercent: 5.0
          }
        ]
      },
      mockUser
    );

    expect(inv.creditLimitWarning).toBeDefined();
    expect(inv.creditLimitWarning).toContain('credit limit of ₹ 500000.00 exceeded');
  });

  it('should reject invoice if dated inside a locked financial period', async () => {
    await expect(
      salesService.createSalesInvoice(
        {
          companyId: mockCompanyId,
          invoiceDate: '2026-03-20', // Locked period
          customerPartyId: mockCustomerId,
          customerName: 'Sri Venkateswara Constructions',
          vehicleNumber: 'AP39TY1234',
          lines: [
            {
              materialId: mockMaterial20mmId,
              materialName: '20mm Aggregate',
              quantity: 10.0,
              unitRate: 500.0,
              gstRatePercent: 5.0
            }
          ]
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });
});
