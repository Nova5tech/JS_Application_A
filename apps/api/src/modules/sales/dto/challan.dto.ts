import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsDateString } from 'class-validator';

export class CreateDeliveryChallanRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsDateString()
  dispatchDate: string;

  @IsNotEmpty()
  @IsString()
  customerPartyId: string;

  @IsNotEmpty()
  @IsString()
  customerName: string;

  @IsNotEmpty()
  @IsString()
  vehicleNumber: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsNotEmpty()
  @IsString()
  destinationSite: string;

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

  @IsNotEmpty()
  @IsString()
  idempotencyKey: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsString()
  tripId?: string;
}
