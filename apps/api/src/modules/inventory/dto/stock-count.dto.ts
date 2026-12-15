import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsDateString, IsBoolean } from 'class-validator';

export class CreateStockCountRequestDto {
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @IsNotEmpty()
  @IsDateString()
  auditDate: string;

  @IsNotEmpty()
  @IsString()
  materialId: string;

  @IsNotEmpty()
  @IsString()
  materialName: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  physicalStockMt: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ApproveStockCountRequestDto {
  @IsNotEmpty()
  @IsBoolean()
  approved: boolean;

  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
