export enum UnitOfMeasure {
  TONNE = 'Tonne',
  CFT = 'CFT',
  BRASS = 'Brass',
  CUBIC_METER = 'm3',
  LOAD = 'Load',
  KG = 'KG',
  LITRE = 'Litre',
  PIECE = 'Piece'
}

export enum MaterialCategory {
  RAW_STONE = 'RAW_STONE',
  AGGREGATE = 'AGGREGATE',
  MANUFACTURED_SAND = 'MANUFACTURED_SAND',
  BASE_MATERIAL = 'BASE_MATERIAL',
  DUST = 'DUST',
  FUEL = 'FUEL',
  SPARE_PARTS = 'SPARE_PARTS',
  CONSUMABLES = 'CONSUMABLES'
}

export enum StockMovementType {
  INWARD_RAW = 'INWARD_RAW',
  PRODUCTION_INPUT = 'PRODUCTION_INPUT',
  PRODUCTION_OUTPUT = 'PRODUCTION_OUTPUT',
  DISPATCH_SALES = 'DISPATCH_SALES',
  STORE_ISSUE = 'STORE_ISSUE',
  DIESEL_ISSUE = 'DIESEL_ISSUE',
  ADJUSTMENT_ADD = 'ADJUSTMENT_ADD',
  ADJUSTMENT_SUB = 'ADJUSTMENT_SUB',
  STOCKPILE_TRANSFER = 'STOCKPILE_TRANSFER'
}

export enum StockCountStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface StockLedgerEntryDto {
  id: string;
  companyId: string;
  materialId: string;
  movementType: StockMovementType;
  movementDate: string;
  quantity: number;
  balanceAfter: number;
  uom: string;
  referenceType: string;
  referenceId?: string;
  referenceNumber?: string;
  remarks?: string;
  createdAt: string;
}

export interface StockBalanceDto {
  id: string;
  companyId: string;
  materialId: string;
  materialName: string;
  category: MaterialCategory;
  currentStock: number;
  uom: string;
  reorderLevel: number;
  lastUpdatedAt: string;
}

export interface WeighbridgeInwardDto {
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
}

export interface CreateInwardSlipDto {
  companyId: string;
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
  royaltyPermitNumber?: string;
  transitPassNumber?: string;
  remarks?: string;
}

export interface ProductionOutputLineDto {
  materialId: string;
  materialName: string;
  gradeSize?: string;
  quantityProducedMt: number;
  outputPercentage?: number;
}

export interface ProductionRunDto {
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
  outputs: ProductionOutputLineDto[];
  createdAt: string;
}

export interface CreateProductionRunDto {
  companyId: string;
  runDate: string;
  shift: 'Day' | 'Night' | 'General';
  crusherUnit?: string;
  startTime?: string;
  endTime?: string;
  machineHours: number;
  electricityKwh?: number;
  rawMaterialId: string;
  rawMaterialConsumedMt: number;
  outputs: ProductionOutputLineDto[];
  remarks?: string;
}

export interface DieselConsumptionDto {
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
}

export interface CreateDieselConsumptionDto {
  companyId: string;
  issueDate: string;
  equipmentType: string;
  vehicleOrEquipmentId: string;
  openingMeter?: number;
  closingMeter?: number;
  quantityLitres: number;
  dieselMaterialId: string;
  purpose?: string;
}

export interface StoresIssueDto {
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
}

export interface CreateStoresIssueDto {
  companyId: string;
  issueDate: string;
  materialId: string;
  materialName: string;
  quantity: number;
  uom: string;
  equipmentMachineName: string;
  issueCategory: 'Maintenance' | 'Breakdown' | 'Routine';
  issuedToTechnician?: string;
  remarks?: string;
}

export interface StockCountDto {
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
  createdAt: string;
}

export interface CreateStockCountDto {
  companyId: string;
  auditDate: string;
  materialId: string;
  materialName: string;
  physicalStockMt: number;
  notes?: string;
}

export interface ApproveStockCountDto {
  approved: boolean;
  rejectionReason?: string;
}
