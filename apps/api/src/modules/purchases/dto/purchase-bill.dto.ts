import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsDateString, IsBoolean, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PurchaseBillLineRequestDto {
  @IsNotEmpty()
  @IsString()
  materialId: string;

  @IsNotEmpty()
  @IsString()
  materialName: string;

  @IsNotEmpty()
  @IsString()
  hsnCode: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.001)
  quantity: number;

  @IsOptional()
  @IsString()
  uom?: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  unitRate: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  gstRatePercent: number; // e.g. 5, 12, 18
}

export class CreatePurchaseBillRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  supplierInvoiceNumber: string;

  @IsNotEmpty()
  @IsDateString()
  supplierInvoiceDate: string;

  @IsNotEmpty()
  @IsDateString()
  billDate: string;

  @IsNotEmpty()
  @IsString()
  supplierPartyId: string;

  @IsNotEmpty()
  @IsString()
  supplierName: string;

  @IsOptional()
  @IsString()
  supplierGstin?: string;

  @IsOptional()
  @IsBoolean()
  isInterstate?: boolean;

  @IsOptional()
  @IsString()
  inwardSlipId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  creditDays?: number;

  @IsOptional()
  @IsString()
  billCategory?: 'INVENTORY_PURCHASE' | 'OPERATING_EXPENSE';

  @IsOptional()
  @IsString()
  expenseLedgerId?: string;

  @IsOptional()
  @IsString()
  tdsSection?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tdsRatePercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tdsAmount?: number;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseBillLineRequestDto)
  lines: PurchaseBillLineRequestDto[];
}

export class AllocateSupplierPaymentRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  paymentVoucherId: string;

  @IsNotEmpty()
  @IsDateString()
  allocationDate: string;

  @IsArray()
  allocations: {
    purchaseBillId: string;
    amount: number;
  }[];
}
