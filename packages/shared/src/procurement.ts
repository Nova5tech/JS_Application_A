export enum ItemClassification {
  RAW_MATERIAL = 'RAW_MATERIAL',
  FINISHED_GOODS = 'FINISHED_GOODS',
  FUEL_LUBRICANT = 'FUEL_LUBRICANT',
  CRUSHER_SPARE = 'CRUSHER_SPARE',
  CONVEYOR_SPARE = 'CONVEYOR_SPARE',
  ELECTRICAL_MECHANICAL = 'ELECTRICAL_MECHANICAL',
  WORKSHOP_STORES = 'WORKSHOP_STORES'
}

export enum ItemCriticality {
  VITAL = 'VITAL',       // Missing part causes complete crusher shutdown
  ESSENTIAL = 'ESSENTIAL', // Plant can run at reduced capacity or short buffer
  DESIRABLE = 'DESIRABLE'  // General stores and routine upkeep
}

export enum ValuationMethod {
  WEIGHTED_AVERAGE = 'WEIGHTED_AVERAGE',
  FIFO = 'FIFO'
}

export enum RequisitionStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PO_GENERATED = 'PO_GENERATED',
  CLOSED = 'CLOSED'
}

export enum PoStatus {
  DRAFT = 'DRAFT',
  APPROVED = 'APPROVED',
  PARTIALLY_FULFILLED = 'PARTIALLY_FULFILLED',
  FULFILLED = 'FULFILLED',
  CANCELLED = 'CANCELLED'
}

export enum GrnStatus {
  RECEIVED = 'RECEIVED',
  INSPECTED = 'INSPECTED',
  POSTED = 'POSTED',
  REVERSED = 'REVERSED'
}

export enum IssueStatus {
  DRAFT = 'DRAFT',
  APPROVED = 'APPROVED',
  ISSUED = 'ISSUED',
  CANCELLED = 'CANCELLED'
}

export enum StockTransferStatus {
  DISPATCHED = 'DISPATCHED',
  IN_TRANSIT = 'IN_TRANSIT',
  RECEIVED = 'RECEIVED',
  CANCELLED = 'CANCELLED'
}

export enum StockAlertLevel {
  ADEQUATE = 'ADEQUATE',
  LOW_STOCK = 'LOW_STOCK',
  CRITICAL = 'CRITICAL',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  EXCESS_STOCK = 'EXCESS_STOCK'
}

export interface EquipmentAssetDto {
  id: string;
  companyId: string;
  assetCode: string;
  name: string;
  modelNumber?: string;
  category: 'JAW_CRUSHER' | 'CONE_CRUSHER' | 'VIBRATING_SCREEN' | 'CONVEYOR' | 'EXCAVATOR' | 'WHEEL_LOADER' | 'TIPPER' | 'DG_SET';
  costCenter: string;
  location: string;
  currentOperatingHours?: number;
  fuelConsumptionBaselineLph?: number; // Litres per hour
  isActive: boolean;
  createdAt: string;
}

export interface ItemMasterDto {
  id: string;
  companyId: string;
  itemCode: string;
  name: string;
  description?: string;
  category: ItemClassification;
  subCategory?: string;
  hsnCode?: string;
  baseUom: string;
  alternateUom?: string;
  conversionFactor?: number; // e.g. 1 Brass = 4.25 MT
  gradeSize?: string;
  minStock: number;
  safetyStock: number;
  reorderPoint: number;
  maxStock: number;
  reorderQuantity: number;
  leadTimeDays: number;
  preferredSupplierId?: string;
  preferredSupplierName?: string;
  storageLocation: string;
  compatibleEquipmentIds?: string[];
  manufacturer?: string;
  partNumber?: string;
  purchaseRate: number;
  sellingRate?: number;
  valuationMethod: ValuationMethod;
  criticality: ItemCriticality;
  currentStock: number;
  stockTracking: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRequisitionItemDto {
  id: string;
  requisitionId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  requiredQuantity: number;
  currentStockAtRequest: number;
  estimatedRate: number;
  estimatedAmount: number;
  remarks?: string;
}

export interface PurchaseRequisitionDto {
  id: string;
  companyId: string;
  requisitionNumber: string; // e.g. PR-2026-0012
  department: string;
  costCenter: string;
  requestedByUserId: string;
  requestedByUserName: string;
  requestDate: string;
  requiredDate: string;
  equipmentId?: string;
  equipmentName?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY';
  justification: string;
  status: RequisitionStatus;
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  approvalRemarks?: string;
  linkedPoId?: string;
  items: PurchaseRequisitionItemDto[];
  totalEstimatedAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderItemDto {
  id: string;
  poId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  hsnCode?: string;
  orderedQuantity: number;
  receivedQuantity: number;
  rejectedQuantity: number;
  pendingQuantity: number;
  unitRate: number;
  gstRatePercent: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
}

export interface PurchaseOrderDto {
  id: string;
  companyId: string;
  poNumber: string; // e.g. PO-2026-0045
  supplierPartyId: string;
  supplierName: string;
  supplierGstin?: string;
  poDate: string;
  expectedDeliveryDate: string;
  paymentTerms: string;
  deliveryTerms?: string;
  freightTerms?: string;
  freightCharges: number;
  status: PoStatus;
  requisitionId?: string;
  requisitionNumber?: string;
  items: PurchaseOrderItemDto[];
  totalTaxable: number;
  totalGst: number;
  grandTotal: number;
  approvedByUserId?: string;
  approvedByUserName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoodsReceiptItemDto {
  id: string;
  grnId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  poQuantity?: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  rejectionReason?: string;
  unitCost: number;
  storageLocation: string;
}

export interface GoodsReceiptNoteDto {
  id: string;
  companyId: string;
  grnNumber: string; // e.g. GRN-2026-0089
  supplierPartyId: string;
  supplierName: string;
  supplierDeliveryChallanNo: string;
  poId?: string;
  poNumber?: string;
  vehicleNumber: string;
  driverName?: string;
  weighmentTicketId?: string;
  weighmentTicketNumber?: string;
  receiptDate: string;
  inspectionRemarks?: string;
  status: GrnStatus;
  inspectedByUserId: string;
  inspectedByUserName: string;
  items: GoodsReceiptItemDto[];
  totalAcceptedCost: number;
  createdAt: string;
  updatedAt: string;
}

export interface MaterialIssueItemDto {
  id: string;
  issueId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  quantity: number;
  unitRate: number;
  totalCost: number;
  sourceLocation: string;
}

export interface MaterialIssueNoteDto {
  id: string;
  companyId: string;
  issueNumber: string; // e.g. MIN-2026-0112
  issueDate: string;
  department: string;
  costCenter: string;
  equipmentId?: string;
  equipmentName?: string;
  purpose: string;
  issuedToPerson: string;
  status: IssueStatus;
  approvedByUserId?: string;
  approvedByUserName?: string;
  issuedByUserId: string;
  issuedByUserName: string;
  items: MaterialIssueItemDto[];
  totalCost: number;
  createdAt: string;
}

export interface MaterialReturnNoteDto {
  id: string;
  companyId: string;
  returnNumber: string; // e.g. MRtn-2026-0009
  returnDate: string;
  originalMinId?: string;
  originalMinNumber?: string;
  costCenter: string;
  equipmentId?: string;
  returnedByPerson: string;
  reason: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  quantity: number;
  unitRate: number;
  totalRestoredCost: number;
  destinationLocation: string;
  receivedByUserId: string;
  receivedByUserName: string;
  createdAt: string;
}

export interface PurchaseReturnNoteDto {
  id: string;
  companyId: string;
  returnNumber: string; // e.g. PRN-2026-0005
  returnDate: string;
  supplierPartyId: string;
  supplierName: string;
  grnId?: string;
  grnNumber?: string;
  vehicleNumber?: string;
  gatePassId?: string;
  gatePassNumber?: string;
  reason: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  returnedQuantity: number;
  debitUnitRate: number;
  totalDebitAmount: number;
  processedByUserId: string;
  createdAt: string;
}

export interface StockTransferItemDto {
  id: string;
  transferId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  quantity: number;
}

export interface StockTransferNoteDto {
  id: string;
  companyId: string;
  transferNumber: string; // e.g. STN-2026-0034
  transferDate: string;
  sourceLocation: string;
  destinationLocation: string;
  vehicleNumber?: string;
  driverName?: string;
  status: StockTransferStatus;
  dispatchedByUserId: string;
  dispatchedByUserName: string;
  receivedByUserId?: string;
  receivedByUserName?: string;
  remarks?: string;
  items: StockTransferItemDto[];
  createdAt: string;
  updatedAt: string;
}

export interface DieselDispenseLogDto {
  id: string;
  companyId: string;
  logNumber: string; // e.g. DSL-2026-0421
  dispenseTimestamp: string;
  tankId: string;
  tankName: string;
  dispenserNozzle: string;
  vehicleNumber?: string;
  equipmentId?: string;
  equipmentName?: string;
  driverOrOperator: string;
  quantityLitres: number;
  hourMeterReading?: number;
  odometerReading?: number;
  baselineLph?: number;
  computedLph?: number;
  isVarianceAlert: boolean;
  dispensedByUserId: string;
  dispensedByUserName: string;
  remarks?: string;
}

export interface FuelTankBalanceDto {
  id: string;
  tankName: string;
  capacityLitres: number;
  currentStockLitres: number;
  currentDipMm: number;
  waterBottomMm: number;
  lastDipDate: string;
  todayReceiptsLitres: number;
  todayIssuesLitres: number;
  openingStockLitres: number;
  reorderLevelLitres: number;
}

export interface StockVerificationCountDto {
  id: string;
  companyId: string;
  countNumber: string; // e.g. SC-2026-0008
  countDate: string;
  location: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  conductedByUserId: string;
  conductedByUserName: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  items: {
    itemId: string;
    itemCode: string;
    itemName: string;
    uom: string;
    systemQuantity: number;
    physicalQuantity: number;
    varianceQuantity: number; // physical - system
    unitRate: number;
    varianceValue: number;
    reason?: string;
  }[];
  totalVarianceValue: number;
  adjustmentVoucherId?: string;
  createdAt: string;
}

export interface LowStockAlertDto {
  id: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  category: ItemClassification;
  storageLocation: string;
  currentStock: number;
  availableStock: number;
  minStock: number;
  reorderPoint: number;
  safetyStock: number;
  reorderQuantity: number;
  shortageQuantity: number;
  uom: string;
  criticality: ItemCriticality;
  alertLevel: StockAlertLevel;
  preferredSupplierId?: string;
  preferredSupplierName?: string;
  leadTimeDays: number;
  lastAlertTimestamp: string;
}
