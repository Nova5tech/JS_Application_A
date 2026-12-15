import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import * as crypto from 'crypto';
import { CompanyService } from '../company/company.service';
import { AuditService } from '../audit/audit.service';
import {
  AuditAction,
  StockMovementType,
  StockCountStatus,
  StockBalanceDto,
  StockLedgerEntryDto,
  WeighbridgeInwardDto,
  ProductionRunDto,
  DieselConsumptionDto,
  StoresIssueDto,
  StockCountDto,
  MaterialCategory
} from '@quarrybooks/shared';
import { CreateInwardSlipRequestDto } from './dto/inward.dto';
import { CreateProductionRunRequestDto } from './dto/production.dto';
import { CreateDieselConsumptionRequestDto, CreateStoresIssueRequestDto } from './dto/diesel-stores.dto';
import { CreateStockCountRequestDto, ApproveStockCountRequestDto } from './dto/stock-count.dto';

interface StockBalanceRecord {
  id: string;
  companyId: string;
  materialId: string;
  materialName: string;
  category: MaterialCategory;
  currentStock: string; // Decimal string
  uom: string;
  reorderLevel: number;
  lastUpdatedAt: string;
}

interface StockLedgerRecord {
  id: string;
  companyId: string;
  materialId: string;
  movementType: StockMovementType;
  movementDate: string;
  quantity: string; // Decimal string (positive or negative)
  balanceAfter: string; // Decimal string
  uom: string;
  referenceType: string;
  referenceId?: string;
  referenceNumber?: string;
  remarks?: string;
  createdAt: string;
  createdBy?: string;
}

interface WeighbridgeInwardRecord {
  id: string;
  companyId: string;
  slipNumber: string;
  inwardDate: string;
  timeIn?: string;
  timeOut?: string;
  vehicleNumber: string;
  driverName?: string;
  supplierPartyId?: string;
  supplierName?: string;
  quarryPitSource?: string;
  materialId: string;
  materialName: string;
  grossWeightMt: number;
  tareWeightMt: number;
  netWeightMt: number;
  royaltyPermitNumber?: string;
  transitPassNumber?: string;
  status: 'COMPLETED' | 'CANCELLED';
  remarks?: string;
  createdAt: string;
  createdBy?: string;
}

interface ProductionRunRecord {
  id: string;
  companyId: string;
  runNumber: string;
  runDate: string;
  shift: 'Day' | 'Night' | 'General';
  crusherUnit: string;
  startTime?: string;
  endTime?: string;
  machineHours: number;
  electricityKwh?: number;
  rawMaterialId: string;
  rawMaterialConsumedMt: number;
  totalFinishedGoodsMt: number;
  processLossMt: number;
  yieldPercentage: number;
  abnormalYieldFlag: boolean;
  remarks?: string;
  outputs: {
    materialId: string;
    materialName: string;
    gradeSize?: string;
    quantityProducedMt: number;
    outputPercentage: number;
  }[];
  createdAt: string;
  createdBy?: string;
}

interface DieselRecord {
  id: string;
  companyId: string;
  slipNumber: string;
  issueDate: string;
  equipmentType: string;
  vehicleOrEquipmentId: string;
  openingMeter?: number;
  closingMeter?: number;
  hoursOrKmRun?: number;
  quantityLitres: number;
  dieselMaterialId: string;
  purpose?: string;
  createdAt: string;
  createdBy?: string;
}

interface StoresRecord {
  id: string;
  companyId: string;
  issueNumber: string;
  issueDate: string;
  materialId: string;
  materialName: string;
  quantity: number;
  uom: string;
  equipmentMachineName: string;
  issueCategory: 'Maintenance' | 'Breakdown' | 'Routine';
  issuedToTechnician?: string;
  remarks?: string;
  createdAt: string;
  createdBy?: string;
}

interface StockCountRecord {
  id: string;
  companyId: string;
  countNumber: string;
  auditDate: string;
  materialId: string;
  materialName: string;
  bookStockMt: number;
  physicalStockMt: number;
  differenceMt: number;
  status: StockCountStatus;
  approvedById?: string;
  approvedAt?: string;
  rejectionReason?: string;
  notes?: string;
  adjustmentEntryId?: string;
  createdAt: string;
  createdBy?: string;
}

@Injectable()
export class InventoryService {
  private stockBalances: Map<string, StockBalanceRecord> = new Map(); // key: `${companyId}:${materialId}`
  private stockLedger: StockLedgerRecord[] = [];
  private inwardSlips: WeighbridgeInwardRecord[] = [];
  private productionRuns: ProductionRunRecord[] = [];
  private dieselLogs: DieselRecord[] = [];
  private storesIssues: StoresRecord[] = [];
  private stockCounts: StockCountRecord[] = [];

  private inwardCounter = 1;
  private productionCounter = 1;
  private dieselCounter = 1;
  private storesCounter = 1;
  private stockCountCounter = 1;

  constructor(
    private readonly companyService: CompanyService,
    private readonly auditService: AuditService
  ) {}

  // -------------------------------------------------------------
  // STOCK BALANCES & LEDGER
  // -------------------------------------------------------------

  getOrCreateStockBalance(companyId: string, materialId: string, materialName: string, category: MaterialCategory, uom = 'Tonne'): StockBalanceRecord {
    const key = `${companyId}:${materialId}`;
    let balance = this.stockBalances.get(key);
    if (!balance) {
      balance = {
        id: crypto.randomUUID(),
        companyId,
        materialId,
        materialName,
        category,
        currentStock: '0.000',
        uom,
        reorderLevel: 0,
        lastUpdatedAt: new Date().toISOString()
      };
      this.stockBalances.set(key, balance);
    }
    return balance;
  }

  getStockBalances(companyId: string): StockBalanceDto[] {
    return Array.from(this.stockBalances.values())
      .filter(b => b.companyId === companyId)
      .map(b => ({
        id: b.id,
        companyId: b.companyId,
        materialId: b.materialId,
        materialName: b.materialName,
        category: b.category,
        currentStock: new Decimal(b.currentStock).toNumber(),
        uom: b.uom,
        reorderLevel: b.reorderLevel,
        lastUpdatedAt: b.lastUpdatedAt
      }));
  }

  getStockLedger(companyId: string, materialId?: string, fromDate?: string, toDate?: string): StockLedgerEntryDto[] {
    let entries = this.stockLedger.filter(e => e.companyId === companyId);
    if (materialId) {
      entries = entries.filter(e => e.materialId === materialId);
    }
    if (fromDate) {
      entries = entries.filter(e => e.movementDate >= fromDate);
    }
    if (toDate) {
      entries = entries.filter(e => e.movementDate <= toDate);
    }

    return entries.map(e => ({
      id: e.id,
      companyId: e.companyId,
      materialId: e.materialId,
      movementType: e.movementType,
      movementDate: e.movementDate,
      quantity: new Decimal(e.quantity).toNumber(),
      balanceAfter: new Decimal(e.balanceAfter).toNumber(),
      uom: e.uom,
      referenceType: e.referenceType,
      referenceId: e.referenceId,
      referenceNumber: e.referenceNumber,
      remarks: e.remarks,
      createdAt: e.createdAt
    }));
  }

  // -------------------------------------------------------------
  // RAW MATERIAL INWARD WEIGHBRIDGE
  // -------------------------------------------------------------

  async createInwardSlip(dto: CreateInwardSlipRequestDto, user: { id: string; username: string }): Promise<WeighbridgeInwardDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.inwardDate);

    let net: Decimal;
    let grossNum = dto.grossWeightMt;
    let tareNum = dto.tareWeightMt;

    if (dto.manualQuantity && dto.manualQuantity > 0) {
      const uom = (dto.manualUom || 'MT').toUpperCase();
      if (uom === 'BRASS') {
        net = new Decimal(dto.manualQuantity).times(4.00);
      } else if (uom === 'CFT') {
        net = new Decimal(dto.manualQuantity).div(100).times(4.00);
      } else {
        net = new Decimal(dto.manualQuantity);
      }
      grossNum = net.toNumber();
      tareNum = 0;
    } else {
      const gross = new Decimal(dto.grossWeightMt);
      const tare = new Decimal(dto.tareWeightMt);

      if (tare.greaterThan(gross)) {
        throw new BadRequestException('Tare weight cannot exceed gross weight');
      }

      net = gross.minus(tare);
    }

    if (net.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Net weight must be strictly greater than zero');
    }

    const netWeightRounded = net.toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    const slipNumber = `INW/26-27/${String(this.inwardCounter++).padStart(4, '0')}`;

    const inwardRecord: WeighbridgeInwardRecord = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      slipNumber,
      inwardDate: dto.inwardDate,
      timeIn: dto.timeIn,
      timeOut: dto.timeOut,
      vehicleNumber: dto.vehicleNumber.toUpperCase().trim(),
      driverName: dto.driverName,
      supplierPartyId: dto.supplierPartyId,
      supplierName: dto.supplierName,
      quarryPitSource: dto.quarryPitSource || 'Main Pit Quarry Face',
      materialId: dto.materialId,
      materialName: dto.materialName,
      grossWeightMt: Number(new Decimal(grossNum).toFixed(3)),
      tareWeightMt: Number(new Decimal(tareNum).toFixed(3)),
      netWeightMt: netWeightRounded.toNumber(),
      royaltyPermitNumber: dto.royaltyPermitNumber,
      transitPassNumber: dto.transitPassNumber,
      status: 'COMPLETED',
      remarks: dto.remarks,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    // Atomic Stock Update
    const stockBalance = this.getOrCreateStockBalance(dto.companyId, dto.materialId, dto.materialName, MaterialCategory.RAW_STONE, 'Tonne');
    const oldStock = new Decimal(stockBalance.currentStock);
    const newStock = oldStock.plus(netWeightRounded);
    stockBalance.currentStock = newStock.toFixed(3);
    stockBalance.lastUpdatedAt = new Date().toISOString();

    const ledgerEntry: StockLedgerRecord = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      materialId: dto.materialId,
      movementType: StockMovementType.INWARD_RAW,
      movementDate: dto.inwardDate,
      quantity: netWeightRounded.toFixed(3),
      balanceAfter: newStock.toFixed(3),
      uom: 'Tonne',
      referenceType: 'WEIGHBRIDGE_INWARD',
      referenceId: inwardRecord.id,
      referenceNumber: slipNumber,
      remarks: `Inward vehicle: ${inwardRecord.vehicleNumber}, Pit: ${inwardRecord.quarryPitSource}`,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    this.stockLedger.push(ledgerEntry);
    this.inwardSlips.unshift(inwardRecord);

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.CREATE,
      entityType: 'WeighbridgeInward',
      entityId: inwardRecord.id,
      details: { companyId: dto.companyId, slipNumber, netWeightMt: inwardRecord.netWeightMt, vehicleNumber: inwardRecord.vehicleNumber }
    });

    return inwardRecord;
  }

  getInwardSlips(companyId: string): WeighbridgeInwardDto[] {
    return this.inwardSlips.filter(s => s.companyId === companyId);
  }

  // -------------------------------------------------------------
  // CRUSHING PRODUCTION ENGINE
  // -------------------------------------------------------------

  async createProductionRun(dto: CreateProductionRunRequestDto, user: { id: string; username: string }): Promise<ProductionRunDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.runDate);

    const inputMt = new Decimal(dto.rawMaterialConsumedMt).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    if (inputMt.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Raw material consumed must be greater than zero');
    }

    if (!dto.outputs || dto.outputs.length === 0) {
      throw new BadRequestException('Production run must produce at least one output grade');
    }

    // Verify raw stone stock availability
    const rawStockBalance = this.getOrCreateStockBalance(dto.companyId, dto.rawMaterialId, 'Raw Boulders (ROM)', MaterialCategory.RAW_STONE, 'Tonne');
    const availableRawStock = new Decimal(rawStockBalance.currentStock);
    if (availableRawStock.lessThan(inputMt)) {
      throw new BadRequestException(
        `Insufficient raw stone stockpile for production run. Available: ${availableRawStock.toFixed(3)} MT, Requested: ${inputMt.toFixed(3)} MT`
      );
    }

    // Sum finished goods output lines
    let totalOutput = new Decimal(0);
    const validatedOutputs = dto.outputs.map(out => {
      const qty = new Decimal(out.quantityProducedMt).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
      if (qty.lessThanOrEqualTo(0)) {
        throw new BadRequestException(`Output quantity for ${out.materialName} must be positive`);
      }
      totalOutput = totalOutput.plus(qty);
      return {
        materialId: out.materialId,
        materialName: out.materialName,
        gradeSize: out.gradeSize,
        quantityProducedMt: qty.toNumber(),
        outputPercentage: 0
      };
    });

    // Invariant check: Cannot produce more stone than raw stone consumed
    if (totalOutput.greaterThan(inputMt)) {
      throw new BadRequestException(
        `Total finished goods produced (${totalOutput.toFixed(3)} MT) cannot exceed raw stone consumed (${inputMt.toFixed(3)} MT)`
      );
    }

    const processLoss = inputMt.minus(totalOutput).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    const yieldPercentage = totalOutput.dividedBy(inputMt).times(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const abnormalYieldFlag = yieldPercentage.lessThan(90); // Alert if yield < 90% (process loss > 10%)

    // Compute percentage share per output line
    validatedOutputs.forEach(o => {
      o.outputPercentage = new Decimal(o.quantityProducedMt).dividedBy(inputMt).times(100).toDecimalPlaces(2).toNumber();
    });

    const runNumber = `PROD/26-27/${String(this.productionCounter++).padStart(4, '0')}`;
    const runId = crypto.randomUUID();

    // ATOMIC TRANSACTION:
    // 1. Decrement Raw Boulder Stock
    const newRawStock = availableRawStock.minus(inputMt);
    rawStockBalance.currentStock = newRawStock.toFixed(3);
    rawStockBalance.lastUpdatedAt = new Date().toISOString();

    const inputLedgerEntry: StockLedgerRecord = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      materialId: dto.rawMaterialId,
      movementType: StockMovementType.PRODUCTION_INPUT,
      movementDate: dto.runDate,
      quantity: inputMt.negated().toFixed(3),
      balanceAfter: newRawStock.toFixed(3),
      uom: 'Tonne',
      referenceType: 'PRODUCTION_RUN',
      referenceId: runId,
      referenceNumber: runNumber,
      remarks: `Crushing run ${runNumber} input consumed (${dto.machineHours} hrs)`,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };
    this.stockLedger.push(inputLedgerEntry);

    // 2. Increment Finished Goods Stockpiles
    for (const out of validatedOutputs) {
      const fgBalance = this.getOrCreateStockBalance(dto.companyId, out.materialId, out.materialName, MaterialCategory.AGGREGATE, 'Tonne');
      const oldFgStock = new Decimal(fgBalance.currentStock);
      const newFgStock = oldFgStock.plus(out.quantityProducedMt);
      fgBalance.currentStock = newFgStock.toFixed(3);
      fgBalance.lastUpdatedAt = new Date().toISOString();

      const outputLedgerEntry: StockLedgerRecord = {
        id: crypto.randomUUID(),
        companyId: dto.companyId,
        materialId: out.materialId,
        movementType: StockMovementType.PRODUCTION_OUTPUT,
        movementDate: dto.runDate,
        quantity: new Decimal(out.quantityProducedMt).toFixed(3),
        balanceAfter: newFgStock.toFixed(3),
        uom: 'Tonne',
        referenceType: 'PRODUCTION_RUN',
        referenceId: runId,
        referenceNumber: runNumber,
        remarks: `Produced grade: ${out.materialName} (${out.gradeSize || 'Aggregate'})`,
        createdAt: new Date().toISOString(),
        createdBy: user.id
      };
      this.stockLedger.push(outputLedgerEntry);
    }

    // 3. Save Production Run Record
    const runRecord: ProductionRunRecord = {
      id: runId,
      companyId: dto.companyId,
      runNumber,
      runDate: dto.runDate,
      shift: dto.shift,
      crusherUnit: dto.crusherUnit || 'Primary Crushing Plant',
      startTime: dto.startTime,
      endTime: dto.endTime,
      machineHours: dto.machineHours,
      electricityKwh: dto.electricityKwh || 0,
      rawMaterialId: dto.rawMaterialId,
      rawMaterialConsumedMt: inputMt.toNumber(),
      totalFinishedGoodsMt: totalOutput.toNumber(),
      processLossMt: processLoss.toNumber(),
      yieldPercentage: yieldPercentage.toNumber(),
      abnormalYieldFlag,
      remarks: dto.remarks,
      outputs: validatedOutputs,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    this.productionRuns.unshift(runRecord);

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.CREATE,
      entityType: 'ProductionRun',
      entityId: runRecord.id,
      details: {
        companyId: dto.companyId,
        runNumber,
        inputMt: runRecord.rawMaterialConsumedMt,
        outputMt: runRecord.totalFinishedGoodsMt,
        yieldPercentage: runRecord.yieldPercentage,
        abnormalYield: abnormalYieldFlag
      }
    });

    return runRecord;
  }

  getProductionRuns(companyId: string): ProductionRunDto[] {
    return this.productionRuns.filter(r => r.companyId === companyId);
  }

  // -------------------------------------------------------------
  // DIESEL & CONSUMABLES TRACKING
  // -------------------------------------------------------------

  async recordDieselConsumption(dto: CreateDieselConsumptionRequestDto, user: { id: string; username: string }): Promise<DieselConsumptionDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.issueDate);

    const qty = new Decimal(dto.quantityLitres).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    if (qty.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Diesel quantity must be greater than zero');
    }

    const dieselBalance = this.getOrCreateStockBalance(dto.companyId, dto.dieselMaterialId, 'Diesel HSD', MaterialCategory.FUEL, 'Litre');
    const availableDiesel = new Decimal(dieselBalance.currentStock);
    if (availableDiesel.lessThan(qty)) {
      throw new BadRequestException(`Insufficient diesel stock. Available: ${availableDiesel.toFixed(2)} Litres, Requested: ${qty.toFixed(2)} Litres`);
    }

    const newStock = availableDiesel.minus(qty);
    dieselBalance.currentStock = newStock.toFixed(2);
    dieselBalance.lastUpdatedAt = new Date().toISOString();

    const slipNumber = `DSL/26-27/${String(this.dieselCounter++).padStart(4, '0')}`;
    const slipId = crypto.randomUUID();

    const hoursOrKmRun = dto.openingMeter && dto.closingMeter ? Math.max(0, dto.closingMeter - dto.openingMeter) : undefined;

    const record: DieselRecord = {
      id: slipId,
      companyId: dto.companyId,
      slipNumber,
      issueDate: dto.issueDate,
      equipmentType: dto.equipmentType,
      vehicleOrEquipmentId: dto.vehicleOrEquipmentId,
      openingMeter: dto.openingMeter,
      closingMeter: dto.closingMeter,
      hoursOrKmRun,
      quantityLitres: qty.toNumber(),
      dieselMaterialId: dto.dieselMaterialId,
      purpose: dto.purpose,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    const ledgerEntry: StockLedgerRecord = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      materialId: dto.dieselMaterialId,
      movementType: StockMovementType.DIESEL_ISSUE,
      movementDate: dto.issueDate,
      quantity: qty.negated().toFixed(2),
      balanceAfter: newStock.toFixed(2),
      uom: 'Litre',
      referenceType: 'DIESEL_ISSUE',
      referenceId: slipId,
      referenceNumber: slipNumber,
      remarks: `Issued to ${dto.equipmentType} (${dto.vehicleOrEquipmentId}), ${qty.toFixed(2)} L`,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    this.stockLedger.push(ledgerEntry);
    this.dieselLogs.unshift(record);

    return record;
  }

  getDieselLogs(companyId: string): DieselConsumptionDto[] {
    return this.dieselLogs.filter(d => d.companyId === companyId);
  }

  async recordStoresIssue(dto: CreateStoresIssueRequestDto, user: { id: string; username: string }): Promise<StoresIssueDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.issueDate);

    const qty = new Decimal(dto.quantity).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    if (qty.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Stores issue quantity must be greater than zero');
    }

    const storesBalance = this.getOrCreateStockBalance(dto.companyId, dto.materialId, dto.materialName, MaterialCategory.SPARE_PARTS, dto.uom);
    const availableStores = new Decimal(storesBalance.currentStock);
    if (availableStores.lessThan(qty)) {
      throw new BadRequestException(`Insufficient spares stock for ${dto.materialName}. Available: ${availableStores.toFixed(3)}, Requested: ${qty.toFixed(3)}`);
    }

    const newStock = availableStores.minus(qty);
    storesBalance.currentStock = newStock.toFixed(3);
    storesBalance.lastUpdatedAt = new Date().toISOString();

    const issueNumber = `STR/26-27/${String(this.storesCounter++).padStart(4, '0')}`;
    const issueId = crypto.randomUUID();

    const record: StoresRecord = {
      id: issueId,
      companyId: dto.companyId,
      issueNumber,
      issueDate: dto.issueDate,
      materialId: dto.materialId,
      materialName: dto.materialName,
      quantity: qty.toNumber(),
      uom: dto.uom,
      equipmentMachineName: dto.equipmentMachineName,
      issueCategory: dto.issueCategory,
      issuedToTechnician: dto.issuedToTechnician,
      remarks: dto.remarks,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    const ledgerEntry: StockLedgerRecord = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      materialId: dto.materialId,
      movementType: StockMovementType.STORE_ISSUE,
      movementDate: dto.issueDate,
      quantity: qty.negated().toFixed(3),
      balanceAfter: newStock.toFixed(3),
      uom: dto.uom,
      referenceType: 'STORE_ISSUE',
      referenceId: issueId,
      referenceNumber: issueNumber,
      remarks: `Issued for ${dto.equipmentMachineName} (${dto.issueCategory})`,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    this.stockLedger.push(ledgerEntry);
    this.storesIssues.unshift(record);

    return record;
  }

  getStoresIssues(companyId: string): StoresIssueDto[] {
    return this.storesIssues.filter(s => s.companyId === companyId);
  }

  // -------------------------------------------------------------
  // PHYSICAL STOCK VERIFICATION & AUDIT APPROVAL
  // -------------------------------------------------------------

  async createStockCount(dto: CreateStockCountRequestDto, user: { id: string; username: string }): Promise<StockCountDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.auditDate);

    const stockBalance = this.getOrCreateStockBalance(dto.companyId, dto.materialId, dto.materialName, MaterialCategory.AGGREGATE, 'Tonne');
    const bookStock = new Decimal(stockBalance.currentStock);
    const physicalStock = new Decimal(dto.physicalStockMt).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    const diff = physicalStock.minus(bookStock).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);

    const countNumber = `STK-AUD/26-27/${String(this.stockCountCounter++).padStart(4, '0')}`;

    // Note: Stock balance is NOT updated here! Awaiting Super Admin approval.
    const countRecord: StockCountRecord = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      countNumber,
      auditDate: dto.auditDate,
      materialId: dto.materialId,
      materialName: dto.materialName,
      bookStockMt: bookStock.toNumber(),
      physicalStockMt: physicalStock.toNumber(),
      differenceMt: diff.toNumber(),
      status: StockCountStatus.PENDING_APPROVAL,
      notes: dto.notes,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    this.stockCounts.unshift(countRecord);

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.CREATE,
      entityType: 'StockCount',
      entityId: countRecord.id,
      details: { companyId: dto.companyId, countNumber, material: dto.materialName, bookStock: countRecord.bookStockMt, physicalStock: countRecord.physicalStockMt }
    });

    return countRecord;
  }

  getStockCounts(companyId: string): StockCountDto[] {
    return this.stockCounts.filter(c => c.companyId === companyId);
  }

  async approveStockCount(
    id: string,
    dto: ApproveStockCountRequestDto,
    user: { id: string; username: string; roles: string[] }
  ): Promise<StockCountDto> {
    const record = this.stockCounts.find(c => c.id === id);
    if (!record) {
      throw new NotFoundException(`Stock count record with ID ${id} not found`);
    }

    if (record.status !== StockCountStatus.PENDING_APPROVAL) {
      throw new BadRequestException(`Stock count has already been processed with status ${record.status}`);
    }

    if (!dto.approved) {
      record.status = StockCountStatus.REJECTED;
      record.rejectionReason = dto.rejectionReason || 'Rejected by Administrator';
      record.approvedById = user.id;
      record.approvedAt = new Date().toISOString();
      return record;
    }

    // Approved: Apply adjustment to official stock ledger and stock balance
    record.status = StockCountStatus.APPROVED;
    record.approvedById = user.id;
    record.approvedAt = new Date().toISOString();

    const diff = new Decimal(record.differenceMt);
    const stockBalance = this.getOrCreateStockBalance(record.companyId, record.materialId, record.materialName, MaterialCategory.AGGREGATE, 'Tonne');
    
    // Set official stock to physical count
    stockBalance.currentStock = new Decimal(record.physicalStockMt).toFixed(3);
    stockBalance.lastUpdatedAt = new Date().toISOString();

    if (!diff.isZero()) {
      const movementType = diff.isPositive() ? StockMovementType.ADJUSTMENT_ADD : StockMovementType.ADJUSTMENT_SUB;
      const ledgerEntryId = crypto.randomUUID();
      
      const ledgerEntry: StockLedgerRecord = {
        id: ledgerEntryId,
        companyId: record.companyId,
        materialId: record.materialId,
        movementType,
        movementDate: record.auditDate,
        quantity: diff.toFixed(3),
        balanceAfter: stockBalance.currentStock,
        uom: 'Tonne',
        referenceType: 'STOCK_ADJUSTMENT',
        referenceId: record.id,
        referenceNumber: record.countNumber,
        remarks: `Physical stock count adjustment approved by ${user.username}. Reason: ${record.notes || 'Periodic physical audit reconciliation'}`,
        createdAt: new Date().toISOString(),
        createdBy: user.id
      };

      this.stockLedger.push(ledgerEntry);
      record.adjustmentEntryId = ledgerEntryId;
    }

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.UPDATE,
      entityType: 'StockCount',
      entityId: record.id,
      details: { companyId: record.companyId, countNumber: record.countNumber, status: record.status, newStock: record.physicalStockMt, diffMt: record.differenceMt }
    });

    return record;
  }
}
