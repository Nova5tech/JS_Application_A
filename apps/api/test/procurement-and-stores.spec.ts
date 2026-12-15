import { Test, TestingModule } from '@nestjs/testing';
import { ProcurementService } from '../src/modules/procurement/procurement.service';
import { AuditService } from '../src/modules/audit/audit.service';
import {
  ItemClassification,
  ItemCriticality,
  RequisitionStatus,
  PoStatus,
  GrnStatus,
  IssueStatus,
  StockTransferStatus,
  StockAlertLevel
} from '@quarrybooks/shared';
import { ConflictException, BadRequestException } from '@nestjs/common';

describe('Procurement and Stores Management Suite', () => {
  let service: ProcurementService;
  const mockAuditService = {
    logEvent: jest.fn()
  };
  const companyId = '50000000-0000-0000-0000-000000000001';
  const mockUser = { id: 'usr-admin-01', username: 'Super Admin' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProcurementService,
        { provide: AuditService, useValue: mockAuditService }
      ]
    }).compile();

    service = module.get<ProcurementService>(ProcurementService);
  });

  it('1. should seed default categories, equipment, and items correctly', () => {
    const categories = service.getCategories();
    expect(categories.length).toBeGreaterThanOrEqual(7);

    const items = service.getItems(companyId);
    expect(items.length).toBeGreaterThanOrEqual(5);

    const eq = service.getEquipment(companyId);
    expect(eq.length).toBeGreaterThanOrEqual(4);
  });

  it('2. should reject creating an item with a duplicate item code (409 Conflict)', () => {
    expect(() => {
      service.createItem(
        {
          companyId,
          itemCode: 'RAW-BLD-01', // already exists
          name: 'Duplicate Boulders',
          category: ItemClassification.RAW_MATERIAL,
          baseUom: 'MT',
          purchaseRate: 250,
          storageLocation: 'Yard'
        },
        mockUser
      );
    }).toThrow(ConflictException);
  });

  it('3. should create a valid spare parts item with machine compatibility', () => {
    const newItem = service.createItem(
      {
        companyId,
        itemCode: 'SPR-VIB-SCR-01',
        name: 'Vibrating Screen Mesh 20mm Polyurethane',
        category: ItemClassification.CRUSHER_SPARE,
        baseUom: 'PIECE',
        purchaseRate: 14500,
        storageLocation: 'Screen Shed Rack 1',
        compatibleEquipmentIds: ['eq-02'],
        reorderPoint: 4,
        minStock: 2,
        safetyStock: 1,
        maxStock: 10,
        reorderQuantity: 6,
        criticality: ItemCriticality.VITAL
      },
      mockUser
    );

    expect(newItem.id).toBeDefined();
    expect(newItem.itemCode).toBe('SPR-VIB-SCR-01');
    expect(newItem.compatibleEquipmentIds).toContain('eq-02');
  });

  it('4. should process the complete Purchase Requisition (PR) lifecycle', () => {
    // Create draft PR
    const pr = service.createRequisition(
      {
        companyId,
        department: 'Plant Operations',
        costCenter: 'Secondary Crushing',
        requiredDate: '2026-11-28',
        priority: 'HIGH',
        justification: 'Vibrating screen mesh torn during operation',
        items: [
          {
            itemId: 'item-spr-roll',
            requiredQuantity: 20,
            estimatedRate: 1450,
            remarks: 'Replacement rollers for conveyor #3'
          }
        ]
      },
      mockUser
    );

    expect(pr.status).toBe(RequisitionStatus.DRAFT);
    expect(pr.totalEstimatedAmount).toBe(29000);

    // Submit PR
    const submitted = service.submitRequisition(pr.id, mockUser);
    expect(submitted.status).toBe(RequisitionStatus.SUBMITTED);

    // Approve PR
    const approved = service.approveRequisition(pr.id, 'Budget approved for conveyor line', mockUser);
    expect(approved.status).toBe(RequisitionStatus.APPROVED);
    expect(approved.reviewedByUserName).toBe('Super Admin');
  });

  it('5. should create Purchase Order (PO) with precise GST and tax totals', () => {
    const po = service.createPo(
      {
        companyId,
        supplierPartyId: 'sup-sandvik-01',
        expectedDeliveryDate: '2026-12-05',
        paymentTerms: '30 Days Net',
        freightCharges: 1500,
        items: [
          {
            itemId: 'item-spr-roll',
            orderedQuantity: 10,
            unitRate: 1450,
            gstRatePercent: 18 // 18% GST: 14500 * 0.18 = 2610
          }
        ]
      },
      mockUser
    );

    expect(po.poNumber).toMatch(/^PO-2026-\d{4}$/);
    expect(po.totalTaxable).toBe(14500);
    expect(po.totalGst).toBe(2610);
    expect(po.grandTotal).toBe(18610); // 14500 + 2610 + 1500
    expect(po.status).toBe(PoStatus.APPROVED);
  });

  it('6. should process Goods Receipt Note (GRN) with accepted/rejected quarantine handling', () => {
    const rollerItem = service.getItemById('item-spr-roll');
    const initialStock = rollerItem.currentStock;

    const grn = service.createGrn(
      {
        companyId,
        supplierPartyId: 'sup-sandvik-01',
        supplierDeliveryChallanNo: 'CH-9921',
        vehicleNumber: 'AP39TG8899',
        driverName: 'Ramesh Driver',
        weighmentTicketId: 'WT-2026-0042',
        inspectionRemarks: '2 units rejected due to cracked bearing housing',
        items: [
          {
            itemId: 'item-spr-roll',
            receivedQuantity: 10,
            acceptedQuantity: 8,
            rejectedQuantity: 2,
            rejectionReason: 'Damaged bearing housing',
            unitCost: 1450,
            storageLocation: 'Conveyor Shed Bin 4'
          }
        ]
      },
      mockUser
    );

    expect(grn.status).toBe(GrnStatus.POSTED);
    expect(grn.items[0].acceptedQuantity).toBe(8);
    expect(grn.items[0].rejectedQuantity).toBe(2);

    // Verify stock incremented ONLY for accepted quantity
    const updatedRoller = service.getItemById('item-spr-roll');
    expect(updatedRoller.currentStock).toBe(initialStock + 8);
  });

  it('7. should enforce stock sufficiency when creating a Material Issue Note (MIN)', () => {
    // Attempting to issue more stock than available should throw BadRequestException
    expect(() => {
      service.createMaterialIssue(
        {
          companyId,
          department: 'Maintenance',
          costCenter: 'Secondary Crushing',
          purpose: 'Emergency Replacement',
          issuedToPerson: 'Lead Technician',
          items: [
            {
              itemId: 'item-spr-mantle', // stock is 0
              quantity: 1,
              sourceLocation: 'Central Warehouse'
            }
          ]
        },
        mockUser
      );
    }).toThrow(BadRequestException);
  });

  it('8. should successfully issue available stock and deduct from inventory balance', () => {
    const roller = service.getItemById('item-spr-roll');
    const stockBefore = roller.currentStock;

    const issue = service.createMaterialIssue(
      {
        companyId,
        department: 'Conveyor Line 1',
        costCenter: 'Plant Conveyors',
        purpose: 'Routine replacement of seized idlers',
        issuedToPerson: 'Mechanic Suresh',
        items: [
          {
            itemId: 'item-spr-roll',
            quantity: 4,
            sourceLocation: 'Conveyor Shed Bin 4'
          }
        ]
      },
      mockUser
    );

    expect(issue.status).toBe(IssueStatus.ISSUED);
    expect(issue.items[0].quantity).toBe(4);

    const stockAfter = service.getItemById('item-spr-roll').currentStock;
    expect(stockAfter).toBe(stockBefore - 4);
  });

  it('9. should handle Material Return Note (MRtn) restoring unconsumed items', () => {
    const roller = service.getItemById('item-spr-roll');
    const stockBefore = roller.currentStock;

    const rtn = service.createMaterialReturn(
      {
        companyId,
        costCenter: 'Plant Conveyors',
        returnedByPerson: 'Mechanic Suresh',
        reason: 'Surplus roller returned after belt maintenance',
        itemId: 'item-spr-roll',
        quantity: 1,
        destinationLocation: 'Conveyor Shed Bin 4'
      },
      mockUser
    );

    expect(rtn.returnNumber).toMatch(/^MRtn-2026-\d{4}$/);
    expect(service.getItemById('item-spr-roll').currentStock).toBe(stockBefore + 1);
  });

  it('10. should track Stock Transfer Notes (STN) across yards and stockpiles', () => {
    const stn = service.createTransfer(
      {
        companyId,
        sourceLocation: 'Stockpile Bay 2',
        destinationLocation: 'WMM Mixing Plant Bin',
        vehicleNumber: 'AP05TG1234',
        driverName: 'Kishore',
        items: [
          {
            itemId: 'item-agg-20',
            quantity: 50
          }
        ]
      },
      mockUser
    );

    expect(stn.status).toBe(StockTransferStatus.IN_TRANSIT);

    const received = service.receiveTransfer(stn.id, mockUser);
    expect(received.status).toBe(StockTransferStatus.RECEIVED);
  });

  it('11. should record diesel dispense log and compute consumption efficiency', () => {
    const tankBefore = service.getFuelTanks()[0].currentStockLitres;

    const dslLog = service.recordDieselDispense(
      {
        companyId,
        tankId: 'tank-01',
        dispenserNozzle: 'Nozzle #1 Heavy Flow',
        equipmentId: 'eq-03', // Volvo Excavator
        driverOrOperator: 'Operator Naidu',
        quantityLitres: 200,
        hourMeterReading: 6128 // 8 hours diff (200L / 8hrs = 25 L/hr)
      },
      mockUser
    );

    expect(dslLog.quantityLitres).toBe(200);
    expect(dslLog.computedLph).toBe(25);
    expect(dslLog.isVarianceAlert).toBe(false); // baseline is 28.5 L/hr

    const tankAfter = service.getFuelTanks()[0].currentStockLitres;
    expect(tankAfter).toBe(tankBefore - 200);
  });

  it('12. should evaluate dynamic low stock and reorder alert levels', () => {
    const alerts = service.getLowStockAlerts(companyId);
    expect(alerts.length).toBeGreaterThan(0);

    // Cone mantle stock is 0 -> OUT_OF_STOCK / CRITICAL
    const mantleAlert = alerts.find(a => a.itemCode === 'SPR-CONE-HP300-M');
    expect(mantleAlert).toBeDefined();
    expect(mantleAlert?.alertLevel).toBe(StockAlertLevel.OUT_OF_STOCK);
    expect(mantleAlert?.criticality).toBe(ItemCriticality.VITAL);
  });

  it('13. should execute two-stage physical stock verification and adjustments', () => {
    const count = service.createStockCount(
      {
        companyId,
        location: 'Conveyor Shed Bin 4',
        items: [
          {
            itemId: 'item-spr-roll',
            physicalQuantity: 15,
            reason: 'Annual audit count'
          }
        ]
      },
      mockUser
    );

    expect(count.status).toBe('SUBMITTED');

    // Manager approval
    const approved = service.approveStockCount(count.id, mockUser);
    expect(approved.status).toBe('APPROVED');
    expect(approved.adjustmentVoucherId).toMatch(/^SAN-2026-\d{4}$/);

    // Physical stock updated to verified count
    expect(service.getItemById('item-spr-roll').currentStock).toBe(15);
  });

  it('14. should generate accurate Stock Valuation Report', () => {
    const valuation = service.getStockValuationReport(companyId);
    expect(valuation.totalValuation).toBeGreaterThan(0);
    expect(valuation.items.length).toBeGreaterThanOrEqual(5);
  });
});
