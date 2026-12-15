import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { AuditService } from '../audit/audit.service';
import {
  AuditAction,
  ItemClassification,
  ItemCriticality,
  ValuationMethod,
  RequisitionStatus,
  PoStatus,
  GrnStatus,
  IssueStatus,
  StockTransferStatus,
  StockAlertLevel,
  ItemMasterDto,
  EquipmentAssetDto,
  PurchaseRequisitionDto,
  PurchaseOrderDto,
  GoodsReceiptNoteDto,
  MaterialIssueNoteDto,
  MaterialReturnNoteDto,
  PurchaseReturnNoteDto,
  StockTransferNoteDto,
  DieselDispenseLogDto,
  FuelTankBalanceDto,
  StockVerificationCountDto,
  LowStockAlertDto
} from '@quarrybooks/shared';
import {
  CreateItemMasterDto,
  CreateEquipmentAssetDto,
  CreatePurchaseRequisitionDto,
  CreatePurchaseOrderDto,
  CreateGoodsReceiptDto,
  CreateMaterialIssueDto,
  CreateMaterialReturnDto,
  CreatePurchaseReturnDto,
  CreateStockTransferDto,
  CreateDieselDispenseDto,
  CreateStockCountDto
} from './dto/procurement.dto';

@Injectable()
export class ProcurementService {
  private items: ItemMasterDto[] = [];
  private equipment: EquipmentAssetDto[] = [];
  private categories: { id: string; name: string; type: ItemClassification; active: boolean }[] = [];
  private requisitions: PurchaseRequisitionDto[] = [];
  private purchaseOrders: PurchaseOrderDto[] = [];
  private goodsReceipts: GoodsReceiptNoteDto[] = [];
  private materialIssues: MaterialIssueNoteDto[] = [];
  private materialReturns: MaterialReturnNoteDto[] = [];
  private purchaseReturns: PurchaseReturnNoteDto[] = [];
  private stockTransfers: StockTransferNoteDto[] = [];
  private dieselLogs: DieselDispenseLogDto[] = [];
  private stockCounts: StockVerificationCountDto[] = [];
  private fuelTanks: FuelTankBalanceDto[] = [];

  constructor(
    private readonly auditService: AuditService
  ) {
    this.seedInitialData();
  }

  private seedInitialData() {
    const cid = '50000000-0000-0000-0000-000000000001';

    // Seed Categories
    this.categories = [
      { id: 'cat-01', name: 'Raw Materials & Boulders', type: ItemClassification.RAW_MATERIAL, active: true },
      { id: 'cat-02', name: 'Finished Crushed Aggregates', type: ItemClassification.FINISHED_GOODS, active: true },
      { id: 'cat-03', name: 'Fuels, Oils & Lubricants', type: ItemClassification.FUEL_LUBRICANT, active: true },
      { id: 'cat-04', name: 'Crusher & Screen Spares', type: ItemClassification.CRUSHER_SPARE, active: true },
      { id: 'cat-05', name: 'Conveyor Belts & Idlers', type: ItemClassification.CONVEYOR_SPARE, active: true },
      { id: 'cat-06', name: 'Electrical & Mechanical', type: ItemClassification.ELECTRICAL_MECHANICAL, active: true },
      { id: 'cat-07', name: 'General Workshop Stores', type: ItemClassification.WORKSHOP_STORES, active: true }
    ];

    // Seed Equipment Assets
    this.equipment = [
      {
        id: 'eq-01',
        companyId: cid,
        assetCode: 'CR-JAW-01',
        name: 'Primary Jaw Crusher (Sandvik CJ411)',
        category: 'JAW_CRUSHER',
        costCenter: 'Primary Crushing',
        location: 'Crushing Line 1',
        currentOperatingHours: 4820,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'eq-02',
        companyId: cid,
        assetCode: 'CR-CONE-01',
        name: 'Secondary Cone Crusher (Metso HP300)',
        category: 'CONE_CRUSHER',
        costCenter: 'Secondary Crushing',
        location: 'Crushing Line 1',
        currentOperatingHours: 3950,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'eq-03',
        companyId: cid,
        assetCode: 'EXC-VOL-01',
        name: 'Volvo EC480D Heavy Excavator',
        category: 'EXCAVATOR',
        costCenter: 'Pit Operations',
        location: 'Quarry Pit North',
        currentOperatingHours: 6120,
        fuelConsumptionBaselineLph: 28.5,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'eq-04',
        companyId: cid,
        assetCode: 'GEN-CAT-01',
        name: 'Caterpillar 500kVA DG Set',
        category: 'DG_SET',
        costCenter: 'Utilities & Power',
        location: 'Generator Shed',
        currentOperatingHours: 2410,
        fuelConsumptionBaselineLph: 65.0,
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    // Seed Items
    this.items = [
      {
        id: 'item-raw-01',
        companyId: cid,
        itemCode: 'RAW-BLD-01',
        name: 'Raw Granite Boulders (ROM)',
        category: ItemClassification.RAW_MATERIAL,
        hsnCode: '25171010',
        baseUom: 'MT',
        alternateUom: 'BRASS',
        conversionFactor: 4.25,
        storageLocation: 'Raw Stockpile Yard A',
        minStock: 500,
        safetyStock: 300,
        reorderPoint: 800,
        maxStock: 5000,
        reorderQuantity: 1500,
        leadTimeDays: 2,
        purchaseRate: 280,
        valuationMethod: ValuationMethod.WEIGHTED_AVERAGE,
        criticality: ItemCriticality.VITAL,
        currentStock: 1240,
        stockTracking: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-agg-20',
        companyId: cid,
        itemCode: 'AGG-20MM-01',
        name: '20mm Crushed Blue Metal Aggregate',
        category: ItemClassification.FINISHED_GOODS,
        hsnCode: '25171010',
        baseUom: 'MT',
        alternateUom: 'CFT',
        conversionFactor: 0.0425,
        storageLocation: 'Stockpile Bay 2',
        minStock: 200,
        safetyStock: 150,
        reorderPoint: 400,
        maxStock: 3000,
        reorderQuantity: 1000,
        leadTimeDays: 1,
        purchaseRate: 410,
        sellingRate: 520,
        valuationMethod: ValuationMethod.WEIGHTED_AVERAGE,
        criticality: ItemCriticality.ESSENTIAL,
        currentStock: 680,
        stockTracking: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-fuel-dsl',
        companyId: cid,
        itemCode: 'FUEL-DSL-01',
        name: 'High Speed Diesel (HSD / BS-VI)',
        category: ItemClassification.FUEL_LUBRICANT,
        hsnCode: '27101930',
        baseUom: 'LITRE',
        storageLocation: 'Main Fuel Tank #1',
        minStock: 3000,
        safetyStock: 2000,
        reorderPoint: 5000,
        maxStock: 20000,
        reorderQuantity: 12000,
        leadTimeDays: 1,
        purchaseRate: 91.50,
        valuationMethod: ValuationMethod.FIFO,
        criticality: ItemCriticality.VITAL,
        currentStock: 6420,
        stockTracking: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-spr-jaw',
        companyId: cid,
        itemCode: 'SPR-JAW-CJ411-M',
        name: 'Moving Jaw Plate (Sandvik CJ411 18% Mn)',
        category: ItemClassification.CRUSHER_SPARE,
        partNumber: 'BG00293120',
        manufacturer: 'Sandvik Mining',
        compatibleEquipmentIds: ['eq-01'],
        baseUom: 'PIECE',
        storageLocation: 'Central Spares Warehouse - Rack A3',
        minStock: 1,
        safetyStock: 1,
        reorderPoint: 2,
        maxStock: 4,
        reorderQuantity: 2,
        leadTimeDays: 14,
        preferredSupplierName: 'Sandvik Mining Supplies',
        purchaseRate: 185000,
        valuationMethod: ValuationMethod.FIFO,
        criticality: ItemCriticality.VITAL,
        currentStock: 1,
        stockTracking: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-spr-mantle',
        companyId: cid,
        itemCode: 'SPR-CONE-HP300-M',
        name: 'Cone Mantle Standard Fine (Metso HP300)',
        category: ItemClassification.CRUSHER_SPARE,
        partNumber: 'N03310022',
        manufacturer: 'Metso Outotec',
        compatibleEquipmentIds: ['eq-02'],
        baseUom: 'PIECE',
        storageLocation: 'Central Spares Warehouse - Rack B1',
        minStock: 1,
        safetyStock: 1,
        reorderPoint: 2,
        maxStock: 3,
        reorderQuantity: 1,
        leadTimeDays: 21,
        preferredSupplierName: 'Metso Spares India Pvt Ltd',
        purchaseRate: 245000,
        valuationMethod: ValuationMethod.FIFO,
        criticality: ItemCriticality.VITAL,
        currentStock: 0,
        stockTracking: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-spr-roll',
        companyId: cid,
        itemCode: 'CONV-ROLL-800-TR',
        name: 'Troughing Carrying Idler Roller (800mm x 127mm)',
        category: ItemClassification.CONVEYOR_SPARE,
        baseUom: 'PIECE',
        storageLocation: 'Conveyor Shed Bin 4',
        minStock: 10,
        safetyStock: 8,
        reorderPoint: 25,
        maxStock: 80,
        reorderQuantity: 40,
        leadTimeDays: 7,
        purchaseRate: 1450,
        valuationMethod: ValuationMethod.WEIGHTED_AVERAGE,
        criticality: ItemCriticality.ESSENTIAL,
        currentStock: 14,
        stockTracking: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    // Seed Fuel Tanks
    this.fuelTanks = [
      {
        id: 'tank-01',
        tankName: 'Main Diesel Tank #1 (Horizontal Cylindrical)',
        capacityLitres: 20000,
        currentStockLitres: 6420,
        currentDipMm: 1140,
        waterBottomMm: 0,
        lastDipDate: new Date().toISOString().split('T')[0],
        todayReceiptsLitres: 0,
        todayIssuesLitres: 380,
        openingStockLitres: 6800,
        reorderLevelLitres: 5000
      },
      {
        id: 'tank-02',
        tankName: 'Auxiliary Generator Tank #2',
        capacityLitres: 5000,
        currentStockLitres: 2150,
        currentDipMm: 780,
        waterBottomMm: 0,
        lastDipDate: new Date().toISOString().split('T')[0],
        todayReceiptsLitres: 0,
        todayIssuesLitres: 120,
        openingStockLitres: 2270,
        reorderLevelLitres: 1500
      }
    ];

    // Seed Sample Requisitions
    this.requisitions = [
      {
        id: 'pr-01',
        companyId: cid,
        requisitionNumber: 'PR-2026-0001',
        department: 'Maintenance & Crushing',
        costCenter: 'Secondary Crushing',
        requestedByUserId: 'usr-admin-01',
        requestedByUserName: 'Super Administrator',
        requestDate: new Date().toISOString().split('T')[0],
        requiredDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
        equipmentId: 'eq-02',
        equipmentName: 'Secondary Cone Crusher (Metso HP300)',
        priority: 'EMERGENCY',
        justification: 'Cone mantle reached 95% wear life. Required immediately to avoid secondary crushing shutdown.',
        status: RequisitionStatus.SUBMITTED,
        items: [
          {
            id: 'pri-01',
            requisitionId: 'pr-01',
            itemId: 'item-spr-mantle',
            itemCode: 'SPR-CONE-HP300-M',
            itemName: 'Cone Mantle Standard Fine (Metso HP300)',
            uom: 'PIECE',
            requiredQuantity: 1,
            currentStockAtRequest: 0,
            estimatedRate: 245000,
            estimatedAmount: 245000,
            remarks: 'Urgent replacement needed'
          }
        ],
        totalEstimatedAmount: 245000,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  }

  // --- 1. ITEM MASTER & CATEGORIES ---

  getItems(companyId: string, category?: ItemClassification, search?: string) {
    let list = this.items.filter(i => i.companyId === companyId);
    if (category) {
      list = list.filter(i => i.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i => i.itemCode.toLowerCase().includes(q) || i.name.toLowerCase().includes(q));
    }
    return list;
  }

  getItemById(id: string) {
    const item = this.items.find(i => i.id === id);
    if (!item) throw new NotFoundException(`Item with id ${id} not found`);
    return item;
  }

  createItem(dto: CreateItemMasterDto, user: any) {
    const exists = this.items.some(
      i => i.companyId === dto.companyId && i.itemCode.toLowerCase() === dto.itemCode.toLowerCase()
    );
    if (exists) {
      throw new ConflictException(`Item with code ${dto.itemCode} already exists`);
    }

    const newItem: ItemMasterDto = {
      id: `item-${Date.now()}`,
      companyId: dto.companyId,
      itemCode: dto.itemCode.toUpperCase().trim(),
      name: dto.name.trim(),
      description: dto.description,
      category: dto.category,
      subCategory: dto.subCategory,
      hsnCode: dto.hsnCode || '25171010',
      baseUom: dto.baseUom,
      alternateUom: dto.alternateUom,
      conversionFactor: dto.conversionFactor || 1,
      gradeSize: dto.gradeSize,
      minStock: dto.minStock ?? 10,
      safetyStock: dto.safetyStock ?? 5,
      reorderPoint: dto.reorderPoint ?? 20,
      maxStock: dto.maxStock ?? 500,
      reorderQuantity: dto.reorderQuantity ?? 50,
      leadTimeDays: dto.leadTimeDays ?? 3,
      preferredSupplierId: dto.preferredSupplierId,
      preferredSupplierName: dto.preferredSupplierName,
      storageLocation: dto.storageLocation,
      compatibleEquipmentIds: dto.compatibleEquipmentIds || [],
      manufacturer: dto.manufacturer,
      partNumber: dto.partNumber,
      purchaseRate: dto.purchaseRate,
      sellingRate: dto.sellingRate,
      valuationMethod: dto.valuationMethod || ValuationMethod.WEIGHTED_AVERAGE,
      criticality: dto.criticality || ItemCriticality.ESSENTIAL,
      currentStock: 0,
      stockTracking: dto.stockTracking ?? true,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.items.push(newItem);
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.CREATE,
      entityType: 'ITEM_MASTER',
      entityId: newItem.id,
      details: { itemCode: newItem.itemCode, name: newItem.name }
    });

    return newItem;
  }

  updateItem(id: string, dto: Partial<CreateItemMasterDto>, user: any) {
    const index = this.items.findIndex(i => i.id === id);
    if (index === -1) throw new NotFoundException(`Item with id ${id} not found`);

    const existing = this.items[index];
    const updated = {
      ...existing,
      ...dto,
      updatedAt: new Date().toISOString()
    };

    this.items[index] = updated;
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.UPDATE,
      entityType: 'ITEM_MASTER',
      entityId: id,
      details: { itemCode: updated.itemCode }
    });

    return updated;
  }

  deleteItem(id: string, user: any) {
    const index = this.items.findIndex(i => i.id === id);
    if (index === -1) throw new NotFoundException(`Item with id ${id} not found`);

    const item = this.items[index];
    if (item.currentStock > 0) {
      throw new BadRequestException(`Cannot delete item ${item.itemCode} with active stock (${item.currentStock} ${item.baseUom})`);
    }

    this.items.splice(index, 1);
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.DELETE,
      entityType: 'ITEM_MASTER',
      entityId: id,
      details: { itemCode: item.itemCode }
    });

    return { success: true, message: `Item ${item.itemCode} deleted` };
  }

  getCategories() {
    return this.categories;
  }

  getEquipment(companyId: string) {
    return this.equipment.filter(e => e.companyId === companyId);
  }

  createEquipment(dto: CreateEquipmentAssetDto, user: any) {
    const newEq: EquipmentAssetDto = {
      id: `eq-${Date.now()}`,
      companyId: dto.companyId,
      assetCode: dto.assetCode.toUpperCase(),
      name: dto.name,
      modelNumber: dto.modelNumber,
      category: dto.category as any,
      costCenter: dto.costCenter,
      location: dto.location,
      currentOperatingHours: dto.currentOperatingHours || 0,
      fuelConsumptionBaselineLph: dto.fuelConsumptionBaselineLph,
      isActive: true,
      createdAt: new Date().toISOString()
    };
    this.equipment.push(newEq);
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.CREATE,
      entityType: 'EQUIPMENT_ASSET',
      entityId: newEq.id,
      details: { assetCode: newEq.assetCode }
    });
    return newEq;
  }

  // --- 2. PURCHASE REQUISITIONS (PR/IND) ---

  getRequisitions(companyId: string) {
    return this.requisitions.filter(r => r.companyId === companyId);
  }

  getRequisitionById(id: string) {
    const pr = this.requisitions.find(r => r.id === id);
    if (!pr) throw new NotFoundException(`Requisition ${id} not found`);
    return pr;
  }

  createRequisition(dto: CreatePurchaseRequisitionDto, user: any) {
    const prNumber = `PR-${new Date().getFullYear()}-${String(this.requisitions.length + 1).padStart(4, '0')}`;
    let totalEstimated = 0;

    const prItems = dto.items.map((item, idx) => {
      const itm = this.items.find(i => i.id === item.itemId);
      const estRate = item.estimatedRate || itm?.purchaseRate || 0;
      const amount = new Decimal(item.requiredQuantity).mul(estRate).toNumber();
      totalEstimated += amount;

      return {
        id: `pri-${Date.now()}-${idx}`,
        requisitionId: '',
        itemId: item.itemId,
        itemCode: itm?.itemCode || 'UNKNOWN',
        itemName: itm?.name || 'Material Item',
        uom: itm?.baseUom || 'PCS',
        requiredQuantity: item.requiredQuantity,
        currentStockAtRequest: itm?.currentStock || 0,
        estimatedRate: estRate,
        estimatedAmount: amount,
        remarks: item.remarks
      };
    });

    const newPr: PurchaseRequisitionDto = {
      id: `pr-${Date.now()}`,
      companyId: dto.companyId,
      requisitionNumber: prNumber,
      department: dto.department,
      costCenter: dto.costCenter,
      requestedByUserId: user?.id || 'usr-admin',
      requestedByUserName: user?.username || 'Operator',
      requestDate: new Date().toISOString().split('T')[0],
      requiredDate: dto.requiredDate,
      equipmentId: dto.equipmentId,
      equipmentName: this.equipment.find(e => e.id === dto.equipmentId)?.name,
      priority: dto.priority || 'MEDIUM',
      justification: dto.justification,
      status: RequisitionStatus.DRAFT,
      items: prItems,
      totalEstimatedAmount: totalEstimated,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    newPr.items.forEach(i => (i.requisitionId = newPr.id));
    this.requisitions.push(newPr);

    return newPr;
  }

  submitRequisition(id: string, user: any) {
    const pr = this.getRequisitionById(id);
    if (pr.status !== RequisitionStatus.DRAFT) {
      throw new BadRequestException(`Requisition ${pr.requisitionNumber} is already ${pr.status}`);
    }
    pr.status = RequisitionStatus.SUBMITTED;
    pr.updatedAt = new Date().toISOString();
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.UPDATE,
      entityType: 'PURCHASE_REQUISITION',
      entityId: id,
      details: { action: 'SUBMITTED' }
    });
    return pr;
  }

  approveRequisition(id: string, approvalRemarks: string, user: any) {
    const pr = this.getRequisitionById(id);
    pr.status = RequisitionStatus.APPROVED;
    pr.reviewedByUserId = user?.id || 'approver';
    pr.reviewedByUserName = user?.username || 'Procurement Manager';
    pr.approvalRemarks = approvalRemarks;
    pr.updatedAt = new Date().toISOString();
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.UPDATE,
      entityType: 'PURCHASE_REQUISITION',
      entityId: id,
      details: { action: 'APPROVED' }
    });
    return pr;
  }

  rejectRequisition(id: string, reason: string, user: any) {
    const pr = this.getRequisitionById(id);
    pr.status = RequisitionStatus.REJECTED;
    pr.reviewedByUserId = user?.id || 'rejecter';
    pr.reviewedByUserName = user?.username || 'Procurement Manager';
    pr.approvalRemarks = reason;
    pr.updatedAt = new Date().toISOString();
    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.UPDATE,
      entityType: 'PURCHASE_REQUISITION',
      entityId: id,
      details: { action: 'REJECTED', reason }
    });
    return pr;
  }

  // --- 3. PURCHASE ORDERS (PO) ---

  getPurchaseOrders(companyId: string) {
    return this.purchaseOrders.filter(p => p.companyId === companyId);
  }

  getPoById(id: string) {
    const po = this.purchaseOrders.find(p => p.id === id);
    if (!po) throw new NotFoundException(`PO ${id} not found`);
    return po;
  }

  createPo(dto: CreatePurchaseOrderDto, user: any) {
    const poNumber = `PO-${new Date().getFullYear()}-${String(this.purchaseOrders.length + 1).padStart(4, '0')}`;
    let totalTaxable = new Decimal(0);
    let totalGst = new Decimal(0);

    const poItems = dto.items.map((line, idx) => {
      const itm = this.items.find(i => i.id === line.itemId);
      const taxable = new Decimal(line.orderedQuantity).mul(line.unitRate);
      const gstPct = line.gstRatePercent !== undefined ? line.gstRatePercent : 18;
      const gstVal = taxable.mul(gstPct).div(100);
      const halfGst = gstVal.div(2).toNumber();

      totalTaxable = totalTaxable.add(taxable);
      totalGst = totalGst.add(gstVal);

      return {
        id: `poi-${Date.now()}-${idx}`,
        poId: '',
        itemId: line.itemId,
        itemCode: itm?.itemCode || 'ITEM',
        itemName: itm?.name || 'Item Name',
        uom: itm?.baseUom || 'PCS',
        hsnCode: itm?.hsnCode,
        orderedQuantity: line.orderedQuantity,
        receivedQuantity: 0,
        rejectedQuantity: 0,
        pendingQuantity: line.orderedQuantity,
        unitRate: line.unitRate,
        gstRatePercent: gstPct,
        taxableAmount: taxable.toNumber(),
        cgstAmount: halfGst,
        sgstAmount: halfGst,
        igstAmount: 0,
        totalAmount: taxable.add(gstVal).toNumber()
      };
    });

    const freight = new Decimal(dto.freightCharges || 0);
    const grandTotal = totalTaxable.add(totalGst).add(freight).toNumber();

    const newPo: PurchaseOrderDto = {
      id: `po-${Date.now()}`,
      companyId: dto.companyId,
      poNumber,
      supplierPartyId: dto.supplierPartyId,
      supplierName: 'Associated Quarry Vendor',
      poDate: new Date().toISOString().split('T')[0],
      expectedDeliveryDate: dto.expectedDeliveryDate,
      paymentTerms: dto.paymentTerms,
      deliveryTerms: dto.deliveryTerms,
      freightTerms: dto.freightTerms,
      freightCharges: freight.toNumber(),
      status: PoStatus.APPROVED,
      requisitionId: dto.requisitionId,
      items: poItems,
      totalTaxable: totalTaxable.toNumber(),
      totalGst: totalGst.toNumber(),
      grandTotal,
      approvedByUserId: user?.id,
      approvedByUserName: user?.username,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    newPo.items.forEach(i => (i.poId = newPo.id));
    this.purchaseOrders.push(newPo);

    if (dto.requisitionId) {
      const pr = this.requisitions.find(r => r.id === dto.requisitionId);
      if (pr) {
        pr.status = RequisitionStatus.PO_GENERATED;
        pr.linkedPoId = newPo.id;
      }
    }

    return newPo;
  }

  // --- 4. GOODS RECEIPT NOTES (GRN) ---

  getGrns(companyId: string) {
    return this.goodsReceipts.filter(g => g.companyId === companyId);
  }

  createGrn(dto: CreateGoodsReceiptDto, user: any) {
    const grnNumber = `GRN-${new Date().getFullYear()}-${String(this.goodsReceipts.length + 1).padStart(4, '0')}`;
    let totalAcceptedCost = new Decimal(0);

    const grnItems = dto.items.map((line, idx) => {
      const itm = this.items.find(i => i.id === line.itemId);
      const unitCost = line.unitCost || itm?.purchaseRate || 0;
      const cost = new Decimal(line.acceptedQuantity).mul(unitCost);
      totalAcceptedCost = totalAcceptedCost.add(cost);

      // Increment physical stock on-hand for accepted items
      if (itm && line.acceptedQuantity > 0) {
        itm.currentStock = new Decimal(itm.currentStock).add(line.acceptedQuantity).toNumber();
        itm.updatedAt = new Date().toISOString();
      }

      // Update linked PO fulfilled balances if PO is referenced
      if (dto.poId) {
        const po = this.purchaseOrders.find(p => p.id === dto.poId);
        if (po) {
          const poLine = po.items.find(pi => pi.itemId === line.itemId);
          if (poLine) {
            poLine.receivedQuantity = new Decimal(poLine.receivedQuantity).add(line.acceptedQuantity).toNumber();
            poLine.rejectedQuantity = new Decimal(poLine.rejectedQuantity).add(line.rejectedQuantity || 0).toNumber();
            poLine.pendingQuantity = Math.max(
              0,
              new Decimal(poLine.orderedQuantity).sub(poLine.receivedQuantity).toNumber()
            );
          }
          const allFulfilled = po.items.every(pi => pi.pendingQuantity <= 0);
          po.status = allFulfilled ? PoStatus.FULFILLED : PoStatus.PARTIALLY_FULFILLED;
        }
      }

      return {
        id: `grni-${Date.now()}-${idx}`,
        grnId: '',
        itemId: line.itemId,
        itemCode: itm?.itemCode || 'ITEM',
        itemName: itm?.name || 'Material Item',
        uom: itm?.baseUom || 'PCS',
        receivedQuantity: line.receivedQuantity,
        acceptedQuantity: line.acceptedQuantity,
        rejectedQuantity: line.rejectedQuantity || 0,
        rejectionReason: line.rejectionReason,
        unitCost,
        storageLocation: line.storageLocation
      };
    });

    const newGrn: GoodsReceiptNoteDto = {
      id: `grn-${Date.now()}`,
      companyId: dto.companyId,
      grnNumber,
      supplierPartyId: dto.supplierPartyId,
      supplierName: 'Registered Supplier',
      supplierDeliveryChallanNo: dto.supplierDeliveryChallanNo,
      poId: dto.poId,
      vehicleNumber: dto.vehicleNumber,
      driverName: dto.driverName,
      weighmentTicketId: dto.weighmentTicketId,
      receiptDate: new Date().toISOString().split('T')[0],
      inspectionRemarks: dto.inspectionRemarks,
      status: GrnStatus.POSTED,
      inspectedByUserId: user?.id || 'inspector',
      inspectedByUserName: user?.username || 'Storekeeper',
      items: grnItems,
      totalAcceptedCost: totalAcceptedCost.toNumber(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    newGrn.items.forEach(i => (i.grnId = newGrn.id));
    this.goodsReceipts.push(newGrn);

    this.auditService.logEvent({
      userId: user?.id || 'sys',
      username: user?.username || 'system',
      action: AuditAction.CREATE,
      entityType: 'GRN',
      entityId: newGrn.id,
      details: { grnNumber, vehicle: newGrn.vehicleNumber }
    });

    return newGrn;
  }

  // --- 5. MATERIAL ISSUE NOTES (MIN) ---

  getIssues(companyId: string) {
    return this.materialIssues.filter(i => i.companyId === companyId);
  }

  createMaterialIssue(dto: CreateMaterialIssueDto, user: any) {
    const minNumber = `MIN-${new Date().getFullYear()}-${String(this.materialIssues.length + 1).padStart(4, '0')}`;
    let totalCost = new Decimal(0);

    const issueItems = dto.items.map((line, idx) => {
      const itm = this.items.find(i => i.id === line.itemId);
      if (!itm) throw new NotFoundException(`Item ${line.itemId} not found`);

      if (itm.currentStock < line.quantity) {
        throw new BadRequestException(
          `Insufficient stock for item ${itm.itemCode}: Requested ${line.quantity} ${itm.baseUom}, Available ${itm.currentStock} ${itm.baseUom}`
        );
      }

      // Deduct stock
      itm.currentStock = new Decimal(itm.currentStock).sub(line.quantity).toNumber();
      itm.updatedAt = new Date().toISOString();

      const cost = new Decimal(line.quantity).mul(itm.purchaseRate);
      totalCost = totalCost.add(cost);

      return {
        id: `mini-${Date.now()}-${idx}`,
        issueId: '',
        itemId: line.itemId,
        itemCode: itm.itemCode,
        itemName: itm.name,
        uom: itm.baseUom,
        quantity: line.quantity,
        unitRate: itm.purchaseRate,
        totalCost: cost.toNumber(),
        sourceLocation: line.sourceLocation
      };
    });

    const newMin: MaterialIssueNoteDto = {
      id: `min-${Date.now()}`,
      companyId: dto.companyId,
      issueNumber: minNumber,
      issueDate: new Date().toISOString().split('T')[0],
      department: dto.department,
      costCenter: dto.costCenter,
      equipmentId: dto.equipmentId,
      equipmentName: this.equipment.find(e => e.id === dto.equipmentId)?.name,
      purpose: dto.purpose,
      issuedToPerson: dto.issuedToPerson,
      status: IssueStatus.ISSUED,
      approvedByUserId: user?.id,
      approvedByUserName: user?.username,
      issuedByUserId: user?.id || 'issuer',
      issuedByUserName: user?.username || 'Storekeeper',
      items: issueItems,
      totalCost: totalCost.toNumber(),
      createdAt: new Date().toISOString()
    };

    newMin.items.forEach(i => (i.issueId = newMin.id));
    this.materialIssues.push(newMin);

    return newMin;
  }

  // --- 6. MATERIAL & PURCHASE RETURNS ---

  getMaterialReturns(companyId: string) {
    return this.materialReturns.filter(r => r.companyId === companyId);
  }

  createMaterialReturn(dto: CreateMaterialReturnDto, user: any) {
    const itm = this.items.find(i => i.id === dto.itemId);
    if (!itm) throw new NotFoundException(`Item ${dto.itemId} not found`);

    // Restore stock
    itm.currentStock = new Decimal(itm.currentStock).add(dto.quantity).toNumber();
    itm.updatedAt = new Date().toISOString();

    const returnNumber = `MRtn-${new Date().getFullYear()}-${String(this.materialReturns.length + 1).padStart(4, '0')}`;
    const totalCost = new Decimal(dto.quantity).mul(itm.purchaseRate).toNumber();

    const newMrtn: MaterialReturnNoteDto = {
      id: `mrtn-${Date.now()}`,
      companyId: dto.companyId,
      returnNumber,
      returnDate: new Date().toISOString().split('T')[0],
      originalMinId: dto.originalMinId,
      costCenter: dto.costCenter,
      equipmentId: dto.equipmentId,
      returnedByPerson: dto.returnedByPerson,
      reason: dto.reason,
      itemId: dto.itemId,
      itemCode: itm.itemCode,
      itemName: itm.name,
      uom: itm.baseUom,
      quantity: dto.quantity,
      unitRate: itm.purchaseRate,
      totalRestoredCost: totalCost,
      destinationLocation: dto.destinationLocation,
      receivedByUserId: user?.id || 'receiver',
      receivedByUserName: user?.username || 'Storekeeper',
      createdAt: new Date().toISOString()
    };

    this.materialReturns.push(newMrtn);
    return newMrtn;
  }

  getPurchaseReturns(companyId: string) {
    return this.purchaseReturns.filter(r => r.companyId === companyId);
  }

  createPurchaseReturn(dto: CreatePurchaseReturnDto, user: any) {
    const itm = this.items.find(i => i.id === dto.itemId);
    if (!itm) throw new NotFoundException(`Item ${dto.itemId} not found`);

    const returnNumber = `PRN-${new Date().getFullYear()}-${String(this.purchaseReturns.length + 1).padStart(4, '0')}`;
    const debitTotal = new Decimal(dto.returnedQuantity).mul(itm.purchaseRate).toNumber();

    const newPrn: PurchaseReturnNoteDto = {
      id: `prn-${Date.now()}`,
      companyId: dto.companyId,
      returnNumber,
      returnDate: new Date().toISOString().split('T')[0],
      supplierPartyId: dto.supplierPartyId,
      supplierName: 'Returned Supplier',
      grnId: dto.grnId,
      vehicleNumber: dto.vehicleNumber,
      reason: dto.reason,
      itemId: dto.itemId,
      itemCode: itm.itemCode,
      itemName: itm.name,
      uom: itm.baseUom,
      returnedQuantity: dto.returnedQuantity,
      debitUnitRate: itm.purchaseRate,
      totalDebitAmount: debitTotal,
      processedByUserId: user?.id || 'proc',
      createdAt: new Date().toISOString()
    };

    this.purchaseReturns.push(newPrn);
    return newPrn;
  }

  // --- 7. STOCK TRANSFERS (STN) ---

  getTransfers(companyId: string) {
    return this.stockTransfers.filter(t => t.companyId === companyId);
  }

  createTransfer(dto: CreateStockTransferDto, user: any) {
    const transferNumber = `STN-${new Date().getFullYear()}-${String(this.stockTransfers.length + 1).padStart(4, '0')}`;

    const transferItems = dto.items.map((line, idx) => {
      const itm = this.items.find(i => i.id === line.itemId);
      return {
        id: `stni-${Date.now()}-${idx}`,
        transferId: '',
        itemId: line.itemId,
        itemCode: itm?.itemCode || 'ITEM',
        itemName: itm?.name || 'Item Name',
        uom: itm?.baseUom || 'MT',
        quantity: line.quantity
      };
    });

    const newStn: StockTransferNoteDto = {
      id: `stn-${Date.now()}`,
      companyId: dto.companyId,
      transferNumber,
      transferDate: new Date().toISOString().split('T')[0],
      sourceLocation: dto.sourceLocation,
      destinationLocation: dto.destinationLocation,
      vehicleNumber: dto.vehicleNumber,
      driverName: dto.driverName,
      status: StockTransferStatus.IN_TRANSIT,
      dispatchedByUserId: user?.id || 'disp',
      dispatchedByUserName: user?.username || 'Yard Supervisor',
      remarks: dto.remarks,
      items: transferItems,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    newStn.items.forEach(i => (i.transferId = newStn.id));
    this.stockTransfers.push(newStn);
    return newStn;
  }

  receiveTransfer(id: string, user: any) {
    const stn = this.stockTransfers.find(t => t.id === id);
    if (!stn) throw new NotFoundException(`Transfer ${id} not found`);
    stn.status = StockTransferStatus.RECEIVED;
    stn.receivedByUserId = user?.id;
    stn.receivedByUserName = user?.username;
    stn.updatedAt = new Date().toISOString();
    return stn;
  }

  // --- 8. DIESEL & FUEL MANAGEMENT ---

  getFuelTanks() {
    return this.fuelTanks;
  }

  getDieselLogs(companyId: string) {
    return this.dieselLogs.filter(d => d.companyId === companyId);
  }

  recordDieselDispense(dto: CreateDieselDispenseDto, user: any) {
    const tank = this.fuelTanks.find(t => t.id === dto.tankId);
    if (!tank) throw new NotFoundException(`Tank ${dto.tankId} not found`);

    if (tank.currentStockLitres < dto.quantityLitres) {
      throw new BadRequestException(
        `Insufficient fuel in ${tank.tankName}: Available ${tank.currentStockLitres} L, Requested ${dto.quantityLitres} L`
      );
    }

    // Deduct tank balance
    tank.currentStockLitres = new Decimal(tank.currentStockLitres).sub(dto.quantityLitres).toNumber();
    tank.todayIssuesLitres = new Decimal(tank.todayIssuesLitres).add(dto.quantityLitres).toNumber();

    // Deduct item master stock for diesel
    const dslItem = this.items.find(i => i.itemCode === 'FUEL-DSL-01');
    if (dslItem) {
      dslItem.currentStock = Math.max(0, new Decimal(dslItem.currentStock).sub(dto.quantityLitres).toNumber());
    }

    const logNumber = `DSL-${new Date().getFullYear()}-${String(this.dieselLogs.length + 1).padStart(4, '0')}`;
    const eq = this.equipment.find(e => e.id === dto.equipmentId);

    // Compute variance check
    let computedLph: number | undefined;
    let isVarianceAlert = false;
    if (eq && eq.currentOperatingHours && dto.hourMeterReading) {
      const hoursDiff = dto.hourMeterReading - eq.currentOperatingHours;
      if (hoursDiff > 0) {
        computedLph = new Decimal(dto.quantityLitres).div(hoursDiff).toDecimalPlaces(2).toNumber();
        if (eq.fuelConsumptionBaselineLph && computedLph > eq.fuelConsumptionBaselineLph * 1.35) {
          isVarianceAlert = true;
        }
      }
      eq.currentOperatingHours = dto.hourMeterReading;
    }

    const newLog: DieselDispenseLogDto = {
      id: `dsl-${Date.now()}`,
      companyId: dto.companyId,
      logNumber,
      dispenseTimestamp: new Date().toISOString(),
      tankId: dto.tankId,
      tankName: tank.tankName,
      dispenserNozzle: dto.dispenserNozzle,
      vehicleNumber: dto.vehicleNumber,
      equipmentId: dto.equipmentId,
      equipmentName: eq?.name,
      driverOrOperator: dto.driverOrOperator,
      quantityLitres: dto.quantityLitres,
      hourMeterReading: dto.hourMeterReading,
      odometerReading: dto.odometerReading,
      baselineLph: eq?.fuelConsumptionBaselineLph,
      computedLph,
      isVarianceAlert,
      dispensedByUserId: user?.id || 'fueler',
      dispensedByUserName: user?.username || 'Fuel Clerk',
      remarks: dto.remarks
    };

    this.dieselLogs.unshift(newLog);
    return newLog;
  }

  // --- 9. LOW-STOCK REORDER ALERTS ---

  getLowStockAlerts(companyId: string) {
    const alerts: LowStockAlertDto[] = [];
    const targetItems = this.items.filter(i => !companyId || i.companyId === companyId);

    targetItems.forEach(itm => {
      let level = StockAlertLevel.ADEQUATE;
      const current = itm.currentStock;

      if (current <= 0) {
        level = StockAlertLevel.OUT_OF_STOCK;
      } else if (current <= itm.safetyStock) {
        level = StockAlertLevel.CRITICAL;
      } else if (current <= itm.reorderPoint) {
        level = StockAlertLevel.LOW_STOCK;
      } else if (current > itm.maxStock) {
        level = StockAlertLevel.EXCESS_STOCK;
      }

      if (level !== StockAlertLevel.ADEQUATE) {
        const shortage = Math.max(0, itm.reorderPoint - current);
        alerts.push({
          id: `alert-${itm.id}`,
          itemId: itm.id,
          itemCode: itm.itemCode,
          itemName: itm.name,
          category: itm.category,
          storageLocation: itm.storageLocation,
          currentStock: itm.currentStock,
          availableStock: itm.currentStock,
          minStock: itm.minStock,
          reorderPoint: itm.reorderPoint,
          safetyStock: itm.safetyStock,
          reorderQuantity: itm.reorderQuantity,
          shortageQuantity: shortage,
          uom: itm.baseUom,
          criticality: itm.criticality,
          alertLevel: level,
          preferredSupplierId: itm.preferredSupplierId,
          preferredSupplierName: itm.preferredSupplierName,
          leadTimeDays: itm.leadTimeDays,
          lastAlertTimestamp: new Date().toISOString()
        });
      }
    });

    return alerts;
  }

  // --- 10. PHYSICAL STOCK VERIFICATION & SAN ---

  getStockCounts(companyId: string) {
    return this.stockCounts.filter(s => s.companyId === companyId);
  }

  createStockCount(dto: CreateStockCountDto, user: any) {
    const countNumber = `SC-${new Date().getFullYear()}-${String(this.stockCounts.length + 1).padStart(4, '0')}`;
    let totalVariance = new Decimal(0);

    const items = dto.items.map(line => {
      const itm = this.items.find(i => i.id === line.itemId);
      const sysQty = itm ? itm.currentStock : 0;
      const variance = new Decimal(line.physicalQuantity).sub(sysQty).toNumber();
      const unitRate = itm ? itm.purchaseRate : 0;
      const val = new Decimal(variance).mul(unitRate).toNumber();
      totalVariance = totalVariance.add(val);

      return {
        itemId: line.itemId,
        itemCode: itm?.itemCode || 'ITEM',
        itemName: itm?.name || 'Item Name',
        uom: itm?.baseUom || 'PCS',
        systemQuantity: sysQty,
        physicalQuantity: line.physicalQuantity,
        varianceQuantity: variance,
        unitRate,
        varianceValue: val,
        reason: line.reason
      };
    });

    const newCount: StockVerificationCountDto = {
      id: `sc-${Date.now()}`,
      companyId: dto.companyId,
      countNumber,
      countDate: new Date().toISOString().split('T')[0],
      location: dto.location,
      status: 'SUBMITTED',
      conductedByUserId: user?.id || 'auditor',
      conductedByUserName: user?.username || 'Stock Verifier',
      items,
      totalVarianceValue: totalVariance.toNumber(),
      createdAt: new Date().toISOString()
    };

    this.stockCounts.push(newCount);
    return newCount;
  }

  approveStockCount(id: string, user: any) {
    const count = this.stockCounts.find(s => s.id === id);
    if (!count) throw new NotFoundException(`Stock count ${id} not found`);

    // Apply physical adjustments to items
    count.items.forEach(line => {
      const itm = this.items.find(i => i.id === line.itemId);
      if (itm) {
        itm.currentStock = line.physicalQuantity;
        itm.updatedAt = new Date().toISOString();
      }
    });

    count.status = 'APPROVED';
    count.approvedByUserId = user?.id;
    count.approvedByUserName = user?.username;
    count.adjustmentVoucherId = `SAN-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;

    return count;
  }

  // --- 11. VALUATION & REPORTS ---

  getStockValuationReport(companyId: string) {
    let totalValuation = new Decimal(0);

    const itemsValuation = this.items.map(itm => {
      const val = new Decimal(itm.currentStock).mul(itm.purchaseRate).toNumber();
      totalValuation = totalValuation.add(val);

      return {
        id: itm.id,
        itemCode: itm.itemCode,
        name: itm.name,
        category: itm.category,
        currentStock: itm.currentStock,
        uom: itm.baseUom,
        unitRate: itm.purchaseRate,
        totalValue: val,
        valuationMethod: itm.valuationMethod
      };
    });

    return {
      companyId,
      asOfDate: new Date().toISOString(),
      currency: 'INR',
      totalValuation: totalValuation.toNumber(),
      items: itemsValuation
    };
  }

  getSpareConsumptionReport(companyId: string) {
    const report: {
      equipmentId: string;
      equipmentName: string;
      totalCost: number;
      partsIssued: { itemCode: string; itemName: string; quantity: number; uom: string; cost: number }[];
    }[] = [];

    const targetEquipment = this.equipment.filter(e => !companyId || e.companyId === companyId);
    targetEquipment.forEach(eq => {
      const issues = this.materialIssues.filter(m => m.equipmentId === eq.id);
      let eqCost = new Decimal(0);
      const parts: any[] = [];

      issues.forEach(iss => {
        iss.items.forEach(item => {
          eqCost = eqCost.add(item.totalCost);
          parts.push({
            itemCode: item.itemCode,
            itemName: item.itemName,
            quantity: item.quantity,
            uom: item.uom,
            cost: item.totalCost
          });
        });
      });

      report.push({
        equipmentId: eq.id,
        equipmentName: eq.name,
        totalCost: eqCost.toNumber(),
        partsIssued: parts
      });
    });

    return report;
  }

  getStorageLocations(companyId: string) {
    return [
      {
        id: 'loc-01',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'YARD-ROM-01',
        name: 'Crusher Primary Yard',
        type: 'STOCKPILE',
        materialCategory: 'RAW_MATERIAL',
        capacity: 15000,
        currentStock: 8240,
        uom: 'MT',
        utilizationPct: 54.9,
        supervisor: 'V. Krishna Rao',
        status: 'ACTIVE'
      },
      {
        id: 'loc-02',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'YARD-AGG-40',
        name: 'Stockpile Bay 1 (40mm)',
        type: 'STOCKPILE',
        materialCategory: 'FINISHED_GOODS',
        capacity: 8000,
        currentStock: 4120,
        uom: 'MT',
        utilizationPct: 51.5,
        supervisor: 'P. Somaraju',
        status: 'ACTIVE'
      },
      {
        id: 'loc-03',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'YARD-AGG-20',
        name: 'Stockpile Bay 2 (20mm High-Grade)',
        type: 'STOCKPILE',
        materialCategory: 'FINISHED_GOODS',
        capacity: 10000,
        currentStock: 6450,
        uom: 'MT',
        utilizationPct: 64.5,
        supervisor: 'P. Somaraju',
        status: 'ACTIVE'
      },
      {
        id: 'loc-04',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'YARD-MSAND-01',
        name: 'Stockpile Bay 4 (M-Sand Concrete)',
        type: 'STOCKPILE',
        materialCategory: 'FINISHED_GOODS',
        capacity: 12000,
        currentStock: 7900,
        uom: 'MT',
        utilizationPct: 65.8,
        supervisor: 'K. Subba Rao',
        status: 'ACTIVE'
      },
      {
        id: 'loc-05',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'STORE-CENTRAL',
        name: 'Central Spares Warehouse',
        type: 'WAREHOUSE',
        materialCategory: 'CRUSHER_SPARE',
        capacity: 5000,
        currentStock: 1420,
        uom: 'NOS',
        utilizationPct: 28.4,
        supervisor: 'M. Venkat',
        status: 'ACTIVE'
      },
      {
        id: 'loc-06',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'FUEL-FARM-01',
        name: 'Diesel Storage Tank 1 (Main Tank)',
        type: 'FUEL_TANK',
        materialCategory: 'FUEL_LUBRICANT',
        capacity: 25000,
        currentStock: 14200,
        uom: 'LITRES',
        utilizationPct: 56.8,
        supervisor: 'G. Suresh',
        status: 'ACTIVE'
      },
      {
        id: 'loc-07',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        code: 'QUARANTINE-01',
        name: 'Inward Quality Quarantine Bay',
        type: 'QUARANTINE',
        materialCategory: 'INSPECTION',
        capacity: 500,
        currentStock: 45,
        uom: 'MT',
        utilizationPct: 9.0,
        supervisor: 'QC Inspector',
        status: 'ACTIVE'
      }
    ];
  }

  updateReorderSettings(itemId: string, settings: any, user: any) {
    const item = this.items.find(i => i.id === itemId);
    if (!item) throw new NotFoundException(`Item with ID ${itemId} not found`);

    if (settings.minStock !== undefined) item.minStock = Number(settings.minStock);
    if (settings.reorderPoint !== undefined) item.reorderPoint = Number(settings.reorderPoint);
    if (settings.maxStock !== undefined) item.maxStock = Number(settings.maxStock);
    if (settings.safetyStock !== undefined) item.safetyStock = Number(settings.safetyStock);
    if (settings.leadTimeDays !== undefined) item.leadTimeDays = Number(settings.leadTimeDays);

    this.auditService.logEvent({
      userId: user?.id || 'admin',
      username: user?.username || 'admin',
      action: AuditAction.UPDATE,
      entityType: 'MATERIAL_ITEM_REORDER',
      entityId: itemId,
      details: { itemCode: item.itemCode, updatedSettings: settings }
    });

    return item;
  }

  getMaterialDispatches(companyId: string) {
    return [
      {
        id: 'mdn-01',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        dispatchNumber: 'MDN-2026-0041',
        challanNumber: 'DC/26-27/0412',
        gatePassNumber: 'GP-OUT-2026-081',
        dispatchDate: new Date(Date.now() - 3600000 * 4).toISOString(),
        customerName: 'Navayuga Engineering Co Ltd',
        vehicleNumber: 'AP39TY4821',
        driverName: 'R. Kondaiah',
        materialName: '20mm Crushed Blue Metal Aggregate',
        sourceStockpile: 'Stockpile Bay 2 (20mm High-Grade)',
        grossWeightMt: 38.45,
        tareWeightMt: 12.20,
        netWeightMt: 26.25,
        status: 'DISPATCHED_CONFIRMED',
        operatorName: 'Gate Operator K. Rao'
      },
      {
        id: 'mdn-02',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        dispatchNumber: 'MDN-2026-0042',
        challanNumber: 'DC/26-27/0413',
        gatePassNumber: 'GP-OUT-2026-082',
        dispatchDate: new Date(Date.now() - 3600000 * 2).toISOString(),
        customerName: 'L&T Construction - Highway Package 4',
        vehicleNumber: 'AP05TC1948',
        driverName: 'S. Appa Rao',
        materialName: 'Manufactured Sand (M-Sand Concrete Grade)',
        sourceStockpile: 'Stockpile Bay 4 (M-Sand Concrete)',
        grossWeightMt: 42.10,
        tareWeightMt: 13.50,
        netWeightMt: 28.60,
        status: 'DISPATCHED_CONFIRMED',
        operatorName: 'Gate Operator K. Rao'
      },
      {
        id: 'mdn-03',
        companyId: companyId || '50000000-0000-0000-0000-000000000001',
        dispatchNumber: 'MDN-2026-0043',
        challanNumber: 'DC/26-27/0414',
        gatePassNumber: 'GP-OUT-2026-083',
        dispatchDate: new Date(Date.now() - 3600000 * 1).toISOString(),
        customerName: 'NCC Urban Infrastructure Ltd',
        vehicleNumber: 'TS08UE9211',
        driverName: 'Ch. Prasad',
        materialName: '40mm Crushed Stone Aggregate',
        sourceStockpile: 'Stockpile Bay 1 (40mm)',
        grossWeightMt: 40.80,
        tareWeightMt: 12.80,
        netWeightMt: 28.00,
        status: 'DISPATCHED_CONFIRMED',
        operatorName: 'Gate Operator K. Rao'
      }
    ];
  }

  getStockAdjustments(companyId: string) {
    return this.stockCounts
      .filter(c => (!companyId || c.companyId === companyId) && c.status === 'APPROVED')
      .map(c => ({
        id: `san-${c.id}`,
        companyId: c.companyId,
        adjustmentNumber: `SAN-${c.countNumber}`,
        countReference: c.countNumber,
        countDate: c.countDate,
        approvedDate: c.createdAt || new Date().toISOString(),
        approverName: c.approvedByUserName || 'Super Administrator',
        reason: 'Periodic Physical Stock Audit & Reconciliation',
        items: c.items.map(i => ({
          itemId: i.itemId,
          itemCode: i.itemCode,
          itemName: i.itemName,
          bookQuantity: i.systemQuantity,
          physicalQuantity: i.physicalQuantity,
          varianceQuantity: i.varianceQuantity,
          uom: i.uom,
          valuationImpact: i.varianceQuantity * (this.items.find(x => x.id === i.itemId)?.purchaseRate || 1000)
        }))
      }));
  }

  getConsumptionLogs(companyId: string) {
    const logs: any[] = [];

    // Map fuel logs
    const filteredDiesel = this.dieselLogs.filter(d => !companyId || d.companyId === companyId);
    filteredDiesel.forEach(d => {
      logs.push({
        id: d.id,
        date: d.dispenseTimestamp,
        type: 'FUEL_DIESEL',
        referenceNumber: d.logNumber,
        targetCode: d.equipmentName || 'DG-SET-01',
        targetName: d.equipmentName || 'Crushing Plant DG Set',
        operator: d.driverOrOperator,
        quantity: d.quantityLitres,
        uom: 'Litres',
        hourMeter: d.hourMeterReading || d.odometerReading || 0,
        consumptionRate: d.computedLph ? `${d.computedLph} L/hr` : '—',
        cost: d.quantityLitres * 94.50
      });
    });

    // Map machinery parts
    const filteredIssues = this.materialIssues.filter(m => !companyId || m.companyId === companyId);
    filteredIssues.forEach(m => {
      m.items.forEach(i => {
        logs.push({
          id: `${m.id}-${i.itemId}`,
          date: m.issueDate,
          type: 'MACHINE_SPARE',
          referenceNumber: m.issueNumber,
          targetCode: m.equipmentName || 'PLANT-CRUSH',
          targetName: m.equipmentName || 'Crushing Plant Line',
          operator: m.issuedByUserName,
          quantity: i.quantity,
          uom: i.uom,
          hourMeter: 'Installed',
          consumptionRate: 'Component Replacement',
          cost: i.totalCost
        });
      });
    });

    return logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
}
