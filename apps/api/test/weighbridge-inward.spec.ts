import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { StockMovementType } from '@quarrybooks/shared';

describe('Weighbridge Inward Engine (Phase 4)', () => {
  let inventoryService: InventoryService;

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockRawStoneId = '00000000-0000-0000-0000-000000000002';
  const mockUser = { id: 'usr-1', username: 'weighbridge_operator' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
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
          provide: AuditService,
          useValue: {
            logEvent: jest.fn()
          }
        }
      ]
    }).compile();

    inventoryService = module.get<InventoryService>(InventoryService);
  });

  it('should calculate net weight correctly (Gross - Tare = Net) and increment raw boulder stock', async () => {
    const inward = await inventoryService.createInwardSlip(
      {
        companyId: mockCompanyId,
        inwardDate: '2026-04-15',
        vehicleNumber: 'AP39TY1234',
        driverName: 'Raju',
        materialId: mockRawStoneId,
        materialName: 'Raw Boulders (ROM)',
        grossWeightMt: 42.65,
        tareWeightMt: 12.15,
        quarryPitSource: 'Pit Face A'
      },
      mockUser
    );

    // Net = 42.650 - 12.150 = 30.500 MT
    expect(inward.netWeightMt).toEqual(30.5);
    expect(inward.slipNumber).toMatch(/^INW\/26-27\/\d{4}$/);

    // Verify stock balance incremented
    const stocks = inventoryService.getStockBalances(mockCompanyId);
    const rawStock = stocks.find(s => s.materialId === mockRawStoneId);
    expect(rawStock).toBeDefined();
    expect(rawStock?.currentStock).toEqual(30.5);

    // Verify stock ledger entry
    const ledger = inventoryService.getStockLedger(mockCompanyId, mockRawStoneId);
    expect(ledger.length).toEqual(1);
    expect(ledger[0].movementType).toEqual(StockMovementType.INWARD_RAW);
    expect(ledger[0].quantity).toEqual(30.5);
    expect(ledger[0].balanceAfter).toEqual(30.5);
  });

  it('should reject inward slip when tare weight exceeds gross weight', async () => {
    await expect(
      inventoryService.createInwardSlip(
        {
          companyId: mockCompanyId,
          inwardDate: '2026-04-15',
          vehicleNumber: 'AP39TY1234',
          materialId: mockRawStoneId,
          materialName: 'Raw Boulders (ROM)',
          grossWeightMt: 12.0,
          tareWeightMt: 25.0
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject inward slip when gross equals tare (net weight is zero)', async () => {
    await expect(
      inventoryService.createInwardSlip(
        {
          companyId: mockCompanyId,
          inwardDate: '2026-04-15',
          vehicleNumber: 'AP39TY1234',
          materialId: mockRawStoneId,
          materialName: 'Raw Boulders (ROM)',
          grossWeightMt: 15.5,
          tareWeightMt: 15.5
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject inward slips in a locked financial period', async () => {
    await expect(
      inventoryService.createInwardSlip(
        {
          companyId: mockCompanyId,
          inwardDate: '2026-03-15', // locked period
          vehicleNumber: 'AP39TY1234',
          materialId: mockRawStoneId,
          materialName: 'Raw Boulders (ROM)',
          grossWeightMt: 35.0,
          tareWeightMt: 10.0
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });
});
