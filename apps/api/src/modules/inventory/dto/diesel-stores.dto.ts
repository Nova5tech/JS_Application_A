import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsDateString, IsIn } from 'class-validator';

export class CreateDieselConsumptionRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsDateString()
  issueDate: string;

  @IsNotEmpty()
  @IsString()
  equipmentType: string;

  @IsNotEmpty()
  @IsString()
  vehicleOrEquipmentId: string;

  @IsOptional()
  @IsNumber()
  openingMeter?: number;

  @IsOptional()
  @IsNumber()
  closingMeter?: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  quantityLitres: number;

  @IsNotEmpty()
  @IsString()
  dieselMaterialId: string;

  @IsOptional()
  @IsString()
  purpose?: string;
}

export class CreateStoresIssueRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsDateString()
  issueDate: string;

  @IsNotEmpty()
  @IsString()
  materialId: string;

  @IsNotEmpty()
  @IsString()
  materialName: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.001)
  quantity: number;

  @IsNotEmpty()
  @IsString()
  uom: string;

  @IsNotEmpty()
  @IsString()
  equipmentMachineName: string;

  @IsNotEmpty()
  @IsIn(['Maintenance', 'Breakdown', 'Routine'])
  issueCategory: 'Maintenance' | 'Breakdown' | 'Routine';

  @IsOptional()
  @IsString()
  issuedToTechnician?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
