import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SalesService } from '../src/modules/sales/sales.service';
import { CompanyService } from '../src/modules/company/company.service';
import { PartyService } from '../src/modules/masters/party.service';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { AuditService } from '../src/modules/audit/audit.service';

describe('Dispatch Challan & Idempotent Stock Deduction (Phase 5)', () => {
  let salesService: SalesService;
  let mockStockRecord: { currentStock: string; lastUpdatedAt: string };

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockCustomerId = '00000000-0000-0000-0000-000000000010';
  const mockMaterial20mmId = '00000000-0000-0000-0000-000000000020';

  const mockUser = { id: 'usr-dispatch', username: 'dispatch_clerk' };

  beforeEach(async () => {
    mockStockRecord = {
      currentStock: '150.000', // 150 MT in stock
      lastUpdatedAt: new Date().toISOString()
    };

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
          useValue: {}
        },
        {
          provide: InventoryService,
          useValue: {
            getOrCreateStockBalance: jest.fn().mockReturnValue(mockStockRecord)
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

  it('should create delivery challan, calculate net weight (Gross - Tare), and decrement finished goods stock', async () => {
    // Gross: 42.50 MT, Tare: 12.50 MT => Net = 30.00 MT
    const challan = await salesService.createDeliveryChallan(
      {
        companyId: mockCompanyId,
        dispatchDate: '2026-05-20',
        customerPartyId: mockCustomerId,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY7788',
        driverName: 'Koteswara Rao',
        destinationSite: 'Site R&B Road Package 3',
        materialId: mockMaterial20mmId,
        materialName: '20mm Aggregate',
        grossWeightMt: 42.5,
        tareWeightMt: 12.5,
        idempotencyKey: 'idemp-challan-001'
      },
      mockUser
    );

    expect(challan.netWeightMt).toEqual(30.0);
    expect(challan.challanNumber).toMatch(/^DC\/26-27\/\d{4}$/);
    expect(challan.status).toEqual('DISPATCHED');

    // Stock should be decremented: 150 - 30 = 120 MT
    expect(mockStockRecord.currentStock).toEqual('120.000');
  });

  it('should enforce idempotency: duplicate submission with same idempotency key returns existing challan without double stock decrement', async () => {
    const payload = {
      companyId: mockCompanyId,
      dispatchDate: '2026-05-20',
      customerPartyId: mockCustomerId,
      customerName: 'Sri Venkateswara Constructions',
      vehicleNumber: 'AP39TY7788',
      driverName: 'Koteswara Rao',
      destinationSite: 'Site R&B Road Package 3',
      materialId: mockMaterial20mmId,
      materialName: '20mm Aggregate',
      grossWeightMt: 42.5,
      tareWeightMt: 12.5,
      idempotencyKey: 'idemp-duplicate-test-01'
    };

    // First attempt: decrements stock 150 -> 120 MT
    const firstChallan = await salesService.createDeliveryChallan(payload, mockUser);
    expect(mockStockRecord.currentStock).toEqual('120.000');

    // Second attempt with exact same idempotencyKey: must return existing challan
    const secondChallan = await salesService.createDeliveryChallan(payload, mockUser);
    expect(secondChallan.id).toEqual(firstChallan.id);
    expect(secondChallan.challanNumber).toEqual(firstChallan.challanNumber);

    // CRITICAL: Stock balance MUST remain 120 MT (NOT decremented again to 90 MT!)
    expect(mockStockRecord.currentStock).toEqual('120.000');
  });

  it('should reject dispatch challan when finished goods stockpile is insufficient', async () => {
    mockStockRecord.currentStock = '20.000'; // Only 20 MT available

    await expect(
      salesService.createDeliveryChallan(
        {
          companyId: mockCompanyId,
          dispatchDate: '2026-05-21',
          customerPartyId: mockCustomerId,
          customerName: 'Sri Venkateswara Constructions',
          vehicleNumber: 'AP39TY7788',
          destinationSite: 'Site R&B',
          materialId: mockMaterial20mmId,
          materialName: '20mm Aggregate',
          grossWeightMt: 50.0,
          tareWeightMt: 15.0, // Net 35 MT > 20 MT
          idempotencyKey: 'idemp-insufficient-test'
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject dispatch challan when tare weight is greater than or equal to gross weight', async () => {
    await expect(
      salesService.createDeliveryChallan(
        {
          companyId: mockCompanyId,
          dispatchDate: '2026-05-21',
          customerPartyId: mockCustomerId,
          customerName: 'Sri Venkateswara Constructions',
          vehicleNumber: 'AP39TY7788',
          destinationSite: 'Site R&B',
          materialId: mockMaterial20mmId,
          materialName: '20mm Aggregate',
          grossWeightMt: 12.0,
          tareWeightMt: 15.0, // Tare > Gross
          idempotencyKey: 'idemp-invalid-weights'
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });
});
