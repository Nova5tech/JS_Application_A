import { IsNotEmpty, IsString, IsEnum, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';
import { VehicleCategory, VehicleOwnership, TripDirection, TripPurpose } from '@quarrybooks/shared';

export class CreateVehicleDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  vehicleNumber: string;

  @IsNotEmpty()
  @IsEnum(VehicleCategory)
  category: VehicleCategory;

  @IsNotEmpty()
  @IsEnum(VehicleOwnership)
  ownership: VehicleOwnership;

  @IsOptional()
  @IsString()
  ownerPartyId?: string;

  @IsOptional()
  @IsString()
  ownerPartyName?: string;

  @IsOptional()
  @IsString()
  transporterName?: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  grossVehicleWeightCapacityMt: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  defaultTareWeightMt?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateVehicleDto {
  @IsOptional()
  @IsEnum(VehicleCategory)
  category?: VehicleCategory;

  @IsOptional()
  @IsEnum(VehicleOwnership)
  ownership?: VehicleOwnership;

  @IsOptional()
  @IsString()
  ownerPartyId?: string;

  @IsOptional()
  @IsString()
  ownerPartyName?: string;

  @IsOptional()
  @IsString()
  transporterName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  grossVehicleWeightCapacityMt?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  defaultTareWeightMt?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateDriverDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  licenceNumber?: string;

  @IsOptional()
  @IsString()
  assignedVehicleId?: string;

  @IsOptional()
  @IsString()
  assignedVehicleNumber?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateDriverDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  licenceNumber?: string;

  @IsOptional()
  @IsString()
  assignedVehicleId?: string;

  @IsOptional()
  @IsString()
  assignedVehicleNumber?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateGateEntryDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsString()
  vehicleNumber: string;

  @IsOptional()
  @IsString()
  vehicleId?: string;

  @IsNotEmpty()
  @IsString()
  driverName: string;

  @IsOptional()
  @IsString()
  driverId?: string;

  @IsOptional()
  @IsString()
  driverPhone?: string;

  @IsOptional()
  @IsString()
  transporterName?: string;

  @IsNotEmpty()
  @IsEnum(TripDirection)
  direction: TripDirection;

  @IsNotEmpty()
  @IsEnum(TripPurpose)
  purpose: TripPurpose;

  @IsOptional()
  @IsString()
  materialId?: string;

  @IsOptional()
  @IsString()
  materialName?: string;

  @IsOptional()
  @IsString()
  partyId?: string;

  @IsOptional()
  @IsString()
  partyName?: string;

  @IsOptional()
  @IsString()
  referenceDocNumber?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CompleteGateExitDto {
  @IsNotEmpty()
  @IsString()
  tripId: string;

  @IsOptional()
  @IsString()
  gatePassNumber?: string;

  @IsOptional()
  @IsNumber()
  verifiedQuantityMt?: number;

  @IsOptional()
  @IsString()
  linkedTransactionType?: string;

  @IsOptional()
  @IsString()
  linkedTransactionId?: string;

  @IsOptional()
  @IsString()
  linkedTransactionNumber?: string;

  @IsOptional()
  @IsString()
  supervisorApprovalNote?: string;
}
