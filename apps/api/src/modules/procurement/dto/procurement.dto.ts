import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
  IsArray,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ItemClassification,
  ItemCriticality,
  ValuationMethod
} from '@quarrybooks/shared';

export class CreateItemMasterDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  itemCode: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty()
  @IsEnum(ItemClassification)
  category: ItemClassification;

  @IsOptional()
  @IsString()
  subCategory?: string;

  @IsOptional()
  @IsString()
  hsnCode?: string;

  @IsNotEmpty()
  @IsString()
  baseUom: string;

  @IsOptional()
  @IsString()
  alternateUom?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.0001)
  conversionFactor?: number;

  @IsOptional()
  @IsString()
  gradeSize?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  safetyStock?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  reorderPoint?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  maxStock?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  reorderQuantity?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  leadTimeDays?: number;

  @IsOptional()
  @IsString()
  preferredSupplierId?: string;

  @IsOptional()
  @IsString()
  preferredSupplierName?: string;

  @IsNotEmpty()
  @IsString()
  storageLocation: string;

  @IsOptional()
  @IsArray()
  compatibleEquipmentIds?: string[];

  @IsOptional()
  @IsString()
  manufacturer?: string;

  @IsOptional()
  @IsString()
  partNumber?: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  purchaseRate: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sellingRate?: number;

  @IsOptional()
  @IsEnum(ValuationMethod)
  valuationMethod?: ValuationMethod;

  @IsOptional()
  @IsEnum(ItemCriticality)
  criticality?: ItemCriticality;

  @IsOptional()
  @IsBoolean()
  stockTracking?: boolean;
}

export class CreateEquipmentAssetDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  assetCode: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  modelNumber?: string;

  @IsNotEmpty()
  @IsString()
  category: string;

  @IsNotEmpty()
  @IsString()
  costCenter: string;

  @IsNotEmpty()
  @IsString()
  location: string;

  @IsOptional()
  @IsNumber()
  currentOperatingHours?: number;

  @IsOptional()
  @IsNumber()
  fuelConsumptionBaselineLph?: number;
}

export class RequisitionLineItemDto {
  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  requiredQuantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedRate?: number;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CreatePurchaseRequisitionDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  department: string;

  @IsNotEmpty()
  @IsString()
  costCenter: string;

  @IsNotEmpty()
  @IsString()
  requiredDate: string;

  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsOptional()
  @IsString()
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY';

  @IsNotEmpty()
  @IsString()
  justification: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RequisitionLineItemDto)
  items: RequisitionLineItemDto[];
}

export class PoLineItemDto {
  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  orderedQuantity: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  unitRate: number;

  @IsOptional()
  @IsNumber()
  gstRatePercent?: number;
}

export class CreatePurchaseOrderDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  supplierPartyId: string;

  @IsNotEmpty()
  @IsString()
  expectedDeliveryDate: string;

  @IsNotEmpty()
  @IsString()
  paymentTerms: string;

  @IsOptional()
  @IsString()
  deliveryTerms?: string;

  @IsOptional()
  @IsString()
  freightTerms?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  freightCharges?: number;

  @IsOptional()
  @IsString()
  requisitionId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PoLineItemDto)
  items: PoLineItemDto[];
}

export class GrnLineItemDto {
  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  receivedQuantity: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  acceptedQuantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  rejectedQuantity?: number;

  @IsOptional()
  @IsString()
  rejectionReason?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  unitCost?: number;

  @IsNotEmpty()
  @IsString()
  storageLocation: string;
}

export class CreateGoodsReceiptDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  supplierPartyId: string;

  @IsNotEmpty()
  @IsString()
  supplierDeliveryChallanNo: string;

  @IsOptional()
  @IsString()
  poId?: string;

  @IsNotEmpty()
  @IsString()
  vehicleNumber: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsOptional()
  @IsString()
  weighmentTicketId?: string;

  @IsOptional()
  @IsString()
  inspectionRemarks?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GrnLineItemDto)
  items: GrnLineItemDto[];
}

export class IssueLineItemDto {
  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsNotEmpty()
  @IsString()
  sourceLocation: string;
}

export class CreateMaterialIssueDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  department: string;

  @IsNotEmpty()
  @IsString()
  costCenter: string;

  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsNotEmpty()
  @IsString()
  purpose: string;

  @IsNotEmpty()
  @IsString()
  issuedToPerson: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IssueLineItemDto)
  items: IssueLineItemDto[];
}

export class CreateMaterialReturnDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsOptional()
  @IsString()
  originalMinId?: string;

  @IsNotEmpty()
  @IsString()
  costCenter: string;

  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsNotEmpty()
  @IsString()
  returnedByPerson: string;

  @IsNotEmpty()
  @IsString()
  reason: string;

  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsNotEmpty()
  @IsString()
  destinationLocation: string;
}

export class CreatePurchaseReturnDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  supplierPartyId: string;

  @IsOptional()
  @IsString()
  grnId?: string;

  @IsOptional()
  @IsString()
  vehicleNumber?: string;

  @IsNotEmpty()
  @IsString()
  reason: string;

  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  returnedQuantity: number;
}

export class TransferLineItemDto {
  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  quantity: number;
}

export class CreateStockTransferDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  sourceLocation: string;

  @IsNotEmpty()
  @IsString()
  destinationLocation: string;

  @IsOptional()
  @IsString()
  vehicleNumber?: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TransferLineItemDto)
  items: TransferLineItemDto[];
}

export class CreateDieselDispenseDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  tankId: string;

  @IsNotEmpty()
  @IsString()
  dispenserNozzle: string;

  @IsOptional()
  @IsString()
  vehicleNumber?: string;

  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsNotEmpty()
  @IsString()
  driverOrOperator: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.1)
  quantityLitres: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  hourMeterReading?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  odometerReading?: number;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class StockCountLineItemDto {
  @IsNotEmpty()
  @IsString()
  itemId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  physicalQuantity: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateStockCountDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  location: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StockCountLineItemDto)
  items: StockCountLineItemDto[];
}
