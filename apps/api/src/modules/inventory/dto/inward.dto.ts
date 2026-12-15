import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsDateString } from 'class-validator';

export class CreateInwardSlipRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsDateString()
  inwardDate: string;

  @IsOptional()
  @IsString()
  timeIn?: string;

  @IsOptional()
  @IsString()
  timeOut?: string;

  @IsNotEmpty()
  @IsString()
  vehicleNumber: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsOptional()
  @IsString()
  supplierPartyId?: string;

  @IsOptional()
  @IsString()
  supplierName?: string;

  @IsOptional()
  @IsString()
  quarryPitSource?: string;

  @IsNotEmpty()
  @IsString()
  materialId: string;

  @IsNotEmpty()
  @IsString()
  materialName: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  grossWeightMt: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  tareWeightMt: number;

  @IsOptional()
  @IsString()
  royaltyPermitNumber?: string;

  @IsOptional()
  @IsString()
  transitPassNumber?: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsString()
  tripId?: string;

  @IsOptional()
  @IsString()
  measurementMode?: string;

  @IsOptional()
  @IsString()
  externalWeighbridgeName?: string;

  @IsOptional()
  @IsString()
  externalSlipNumber?: string;

  @IsOptional()
  @IsNumber()
  manualQuantity?: number;

  @IsOptional()
  @IsString()
  manualUom?: string;

  @IsOptional()
  @IsString()
  manualApprovedBy?: string;
}
