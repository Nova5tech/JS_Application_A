import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { CompanyService } from '../src/modules/company/company.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { StockCountStatus, StockMovementType, MaterialCategory } from '@quarrybooks/shared';

describe('Diesel Tracking & Physical Stock Verification (Phase 4)', () => {
  let inventoryService: InventoryService;

  const mockCompanyId = '00000000-0000-0000-0000-000000000001';
  const mockDieselId = '00000000-0000-0000-0000-000000000010';
  const mockAggregateId = '00000000-0000-0000-0000-000000000020';
  const mockSpareId = '00000000-0000-0000-0000-000000000030';

  const mockOperator = { id: 'usr-op', username: 'operator' };
  const mockSuperAdmin = { id: 'usr-admin', username: 'superadmin', roles: ['SUPER_ADMIN'] };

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

    // Seed diesel stock: 5000 Litres
    const dieselBalance = inventoryService.getOrCreateStockBalance(
      mockCompanyId,
      mockDieselId,
      'Diesel HSD',
      MaterialCategory.FUEL,
      'Litre'
    );
    dieselBalance.currentStock = '5000.00';

    // Seed aggregate stock: 250 MT
    const aggBalance = inventoryService.getOrCreateStockBalance(
      mockCompanyId,
      mockAggregateId,
      '20mm Aggregate',
      MaterialCategory.AGGREGATE,
      'Tonne'
    );
    aggBalance.currentStock = '250.000';

    // Seed spares: 10 Pieces
    const spareBalance = inventoryService.getOrCreateStockBalance(
      mockCompanyId,
      mockSpareId,
      'Jaw Crusher Toggle Plate',
      MaterialCategory.SPARE_PARTS,
      'Piece'
    );
    spareBalance.currentStock = '10.000';
  });

  it('should record diesel consumption and decrement fuel stock balance', async () => {
    const dieselLog = await inventoryService.recordDieselConsumption(
      {
        companyId: mockCompanyId,
        issueDate: '2026-04-21',
        equipmentType: 'Excavator CAT 320D',
        vehicleOrEquipmentId: 'EXC-01',
        openingMeter: 4500.5,
        closingMeter: 4510.5,
        quantityLitres: 120.0,
        dieselMaterialId: mockDieselId,
        purpose: 'Quarry bench extraction'
      },
      mockOperator
    );

    expect(dieselLog.quantityLitres).toEqual(120.0);
    expect(dieselLog.hoursOrKmRun).toEqual(10.0);
    expect(dieselLog.slipNumber).toMatch(/^DSL\/26-27\/\d{4}$/);

    const stocks = inventoryService.getStockBalances(mockCompanyId);
    const fuelStock = stocks.find(s => s.materialId === mockDieselId);
    expect(fuelStock?.currentStock).toEqual(4880.0); // 5000 - 120 = 4880
  });

  it('should reject diesel issue when requested quantity exceeds available stock', async () => {
    await expect(
      inventoryService.recordDieselConsumption(
        {
          companyId: mockCompanyId,
          issueDate: '2026-04-21',
          equipmentType: 'Crusher Genset',
          vehicleOrEquipmentId: 'GEN-01',
          quantityLitres: 6000.0, // only 5000 in stock
          dieselMaterialId: mockDieselId
        },
        mockOperator
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('should record stores issue and decrement spares inventory', async () => {
    const storesLog = await inventoryService.recordStoresIssue(
      {
        companyId: mockCompanyId,
        issueDate: '2026-04-22',
        materialId: mockSpareId,
        materialName: 'Jaw Crusher Toggle Plate',
        quantity: 2,
        uom: 'Piece',
        equipmentMachineName: 'Primary Jaw Crusher 36x24',
        issueCategory: 'Breakdown',
        issuedToTechnician: 'Narasimha Rao'
      },
      mockOperator
    );

    expect(storesLog.quantity).toEqual(2);
    expect(storesLog.issueNumber).toMatch(/^STR\/26-27\/\d{4}$/);

    const stocks = inventoryService.getStockBalances(mockCompanyId);
    const spareStock = stocks.find(s => s.materialId === mockSpareId);
    expect(spareStock?.currentStock).toEqual(8.0); // 10 - 2 = 8
  });

  it('should create physical stock count in PENDING_APPROVAL without mutating book stock until approved', async () => {
    // Current book stock is 250 MT. Physical count audits 242 MT (shortage of 8 MT)
    const count = await inventoryService.createStockCount(
      {
        companyId: mockCompanyId,
        auditDate: '2026-04-25',
        materialId: mockAggregateId,
        materialName: '20mm Aggregate',
        physicalStockMt: 242.0,
        notes: 'Monthly physical stockpile measurement by survey team'
      },
      mockOperator
    );

    expect(count.bookStockMt).toEqual(250.0);
    expect(count.physicalStockMt).toEqual(242.0);
    expect(count.differenceMt).toEqual(-8.0);
    expect(count.status).toEqual(StockCountStatus.PENDING_APPROVAL);

    // Book stock MUST NOT change before approval!
    let stocks = inventoryService.getStockBalances(mockCompanyId);
    let aggStock = stocks.find(s => s.materialId === mockAggregateId);
    expect(aggStock?.currentStock).toEqual(250.0);

    // Now Super Admin approves the stock adjustment
    const approved = await inventoryService.approveStockCount(
      count.id,
      { approved: true },
      mockSuperAdmin
    );

    expect(approved.status).toEqual(StockCountStatus.APPROVED);

    // Official stock balance MUST now reflect physical count: 242 MT
    stocks = inventoryService.getStockBalances(mockCompanyId);
    aggStock = stocks.find(s => s.materialId === mockAggregateId);
    expect(aggStock?.currentStock).toEqual(242.0);

    // Stock ledger MUST have an ADJUSTMENT_SUB entry for -8.0 MT
    const ledger = inventoryService.getStockLedger(mockCompanyId, mockAggregateId);
    const adjEntries = ledger.filter(l => l.movementType === StockMovementType.ADJUSTMENT_SUB);
    expect(adjEntries.length).toEqual(1);
    expect(adjEntries[0].quantity).toEqual(-8.0);
    expect(adjEntries[0].balanceAfter).toEqual(242.0);
  });

  it('should leave book stock untouched if stock count is rejected', async () => {
    const count = await inventoryService.createStockCount(
      {
        companyId: mockCompanyId,
        auditDate: '2026-04-25',
        materialId: mockAggregateId,
        materialName: '20mm Aggregate',
        physicalStockMt: 300.0,
        notes: 'Erroneous count'
      },
      mockOperator
    );

    const rejected = await inventoryService.approveStockCount(
      count.id,
      { approved: false, rejectionReason: 'Survey angle miscalculation; recount required' },
      mockSuperAdmin
    );

    expect(rejected.status).toEqual(StockCountStatus.REJECTED);

    // Stock remains unchanged at 250 MT
    const stocks = inventoryService.getStockBalances(mockCompanyId);
    const aggStock = stocks.find(s => s.materialId === mockAggregateId);
    expect(aggStock?.currentStock).toEqual(250.0);
  });
});
