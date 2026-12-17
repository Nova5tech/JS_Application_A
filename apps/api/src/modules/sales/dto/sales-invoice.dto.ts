import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsDateString, IsBoolean, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class SalesInvoiceLineRequestDto {
  @IsNotEmpty()
  @IsString()
  materialId: string;

  @IsNotEmpty()
  @IsString()
  materialName: string;

  @IsOptional()
  @IsString()
  hsnCode?: string;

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

export class CreateSalesInvoiceRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsDateString()
  invoiceDate: string;

  @IsNotEmpty()
  @IsString()
  customerPartyId: string;

  @IsNotEmpty()
  @IsString()
  customerName: string;

  @IsOptional()
  @IsString()
  customerGstin?: string;

  @IsOptional()
  @IsString()
  placeOfSupply?: string;

  @IsOptional()
  @IsBoolean()
  isInterstate?: boolean;

  @IsNotEmpty()
  @IsString()
  vehicleNumber: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsOptional()
  @IsString()
  destinationSite?: string;

  @IsOptional()
  @IsString()
  ewayBillNumber?: string;

  @IsOptional()
  @IsString()
  weighbridgeSlipId?: string;

  @IsOptional()
  @IsString()
  challanId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  creditDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  freightCharges?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  loadingCharges?: number;

  @IsOptional()
  @IsString()
  transporterName?: string;

  @IsOptional()
  @IsString()
  saleType?: 'CREDIT' | 'ADVANCE';

  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SalesInvoiceLineRequestDto)
  lines: SalesInvoiceLineRequestDto[];
}

export class AllocateReceiptRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  receiptVoucherId: string;

  @IsNotEmpty()
  @IsDateString()
  allocationDate: string;

  @IsArray()
  allocations: {
    invoiceId: string;
    amount: number;
  }[];
}
