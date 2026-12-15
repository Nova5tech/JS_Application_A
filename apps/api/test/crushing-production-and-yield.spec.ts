import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { StockMovementType, MaterialCategory } from '@quarrybooks/shared';

describe('Crushing Production & Yield Engine (Phase 4)', () => {
  let inventoryService: InventoryService;

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockRawStoneId = '00000000-0000-0000-0000-000000000002';
  const mock40mmId = '00000000-0000-0000-0000-000000000003';
  const mock20mmId = '00000000-0000-0000-0000-000000000004';
  const mock10mmId = '00000000-0000-0000-0000-000000000005';
  const mockDustId = '00000000-0000-0000-0000-000000000006';

  const mockUser = { id: 'usr-supervisor', username: 'plant_supervisor' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        {
          provide: CompanyService,
          useValue: {
            assertDateNotInLockedPeriod: jest.fn()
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

    // Seed initial raw boulder stock: 100 MT
    const rawBalance = inventoryService.getOrCreateStockBalance(
      mockCompanyId,
      mockRawStoneId,
      'Raw Boulders (ROM)',
      MaterialCategory.RAW_STONE,
      'Tonne'
    );
    rawBalance.currentStock = '100.000';
  });

  it('should process multi-grade production run, deduct raw boulder and increment aggregate stockpiles', async () => {
    const run = await inventoryService.createProductionRun(
      {
        companyId: mockCompanyId,
        runDate: '2026-04-18',
        shift: 'Day',
        crusherUnit: 'Crusher Line 1',
        machineHours: 8.5,
        electricityKwh: 1250,
        rawMaterialId: mockRawStoneId,
        rawMaterialConsumedMt: 80.0, // Consuming 80 MT of raw boulders
        outputs: [
          { materialId: mock40mmId, materialName: '40mm Aggregate', gradeSize: '40mm', quantityProducedMt: 18.0 },
          { materialId: mock20mmId, materialName: '20mm Aggregate', gradeSize: '20mm', quantityProducedMt: 32.0 },
          { materialId: mock10mmId, materialName: '10mm Aggregate', gradeSize: '10mm', quantityProducedMt: 15.0 },
          { materialId: mockDustId, materialName: 'Stone Dust', gradeSize: 'Dust', quantityProducedMt: 10.0 }
        ]
      },
      mockUser
    );

    // Total output = 18 + 32 + 15 + 10 = 75.0 MT
    expect(run.totalFinishedGoodsMt).toEqual(75.0);
    // Process loss = 80 - 75 = 5.0 MT
    expect(run.processLossMt).toEqual(5.0);
    // Yield % = 75 / 80 * 100 = 93.75%
    expect(run.yieldPercentage).toEqual(93.75);
    // Above 90% => abnormalYieldFlag is false
    expect(run.abnormalYieldFlag).toBe(false);

    // Check raw boulder stockpile balance: 100 - 80 = 20.0 MT
    const stocks = inventoryService.getStockBalances(mockCompanyId);
    const rawStock = stocks.find(s => s.materialId === mockRawStoneId);
    expect(rawStock?.currentStock).toEqual(20.0);

    // Check finished goods stockpiles
    const stock20mm = stocks.find(s => s.materialId === mock20mmId);
    expect(stock20mm?.currentStock).toEqual(32.0);

    const stockDust = stocks.find(s => s.materialId === mockDustId);
    expect(stockDust?.currentStock).toEqual(10.0);

    // Verify stock ledger entries
    const ledger = inventoryService.getStockLedger(mockCompanyId);
    const inputEntries = ledger.filter(l => l.movementType === StockMovementType.PRODUCTION_INPUT);
    expect(inputEntries.length).toEqual(1);
    expect(inputEntries[0].quantity).toEqual(-80.0);

    const outputEntries = ledger.filter(l => l.movementType === StockMovementType.PRODUCTION_OUTPUT);
    expect(outputEntries.length).toEqual(4);
  });

  it('should flag abnormal yield when yield percentage falls below 90% (process loss > 10%)', async () => {
    const run = await inventoryService.createProductionRun(
      {
        companyId: mockCompanyId,
        runDate: '2026-04-19',
        shift: 'Night',
        machineHours: 7.0,
        rawMaterialId: mockRawStoneId,
        rawMaterialConsumedMt: 50.0,
        outputs: [
          // Total output = 42 MT out of 50 MT => yield = 84%, loss = 16% (abnormal)
          { materialId: mock20mmId, materialName: '20mm Aggregate', gradeSize: '20mm', quantityProducedMt: 42.0 }
        ]
      },
      mockUser
    );

    expect(run.yieldPercentage).toEqual(84.0);
    expect(run.processLossMt).toEqual(8.0);
    expect(run.abnormalYieldFlag).toBe(true);
  });

  it('should reject production run when total output exceeds raw stone consumed', async () => {
    await expect(
      inventoryService.createProductionRun(
        {
          companyId: mockCompanyId,
          runDate: '2026-04-20',
          shift: 'Day',
          machineHours: 6.0,
          rawMaterialId: mockRawStoneId,
          rawMaterialConsumedMt: 50.0,
          outputs: [
            // Total output 55 MT > 50 MT consumed
            { materialId: mock20mmId, materialName: '20mm Aggregate', gradeSize: '20mm', quantityProducedMt: 55.0 }
          ]
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject production run when raw boulder stockpile is insufficient', async () => {
    await expect(
      inventoryService.createProductionRun(
        {
          companyId: mockCompanyId,
          runDate: '2026-04-20',
          shift: 'Day',
          machineHours: 6.0,
          rawMaterialId: mockRawStoneId,
          rawMaterialConsumedMt: 150.0, // Only 100 MT in stock
          outputs: [
            { materialId: mock20mmId, materialName: '20mm Aggregate', gradeSize: '20mm', quantityProducedMt: 140.0 }
          ]
        },
        mockUser
      )
    ).rejects.toThrow(BadRequestException);
  });
});
