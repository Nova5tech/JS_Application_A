import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsOptional,
  IsBoolean
} from 'class-validator';
import { MaterialCategory, UnitOfMeasure } from '@quarrybooks/shared';

export class CreateMaterialDto {
  @IsNotEmpty({ message: 'Company ID is required' })
  @IsString()
  companyId!: string;

  @IsNotEmpty({ message: 'Material code is required' })
  @IsString()
  code!: string;

  @IsNotEmpty({ message: 'Material name is required' })
  @IsString()
  name!: string;

  @IsNotEmpty({ message: 'Category is required' })
  @IsEnum(MaterialCategory)
  category!: MaterialCategory;

  @IsOptional()
  @IsString()
  gradeSize?: string;

  @IsNotEmpty({ message: 'HSN code is required' })
  @IsString()
  hsnCode!: string;

  @IsNotEmpty({ message: 'Base UOM is required' })
  @IsEnum(UnitOfMeasure)
  baseUom!: UnitOfMeasure;

  @IsOptional()
  @IsString()
  minStockLevel?: string;

  @IsOptional()
  @IsString()
  standardRate?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateMaterialConversionDto {
  @IsNotEmpty()
  @IsEnum(UnitOfMeasure)
  fromUom!: UnitOfMeasure;

  @IsNotEmpty()
  @IsEnum(UnitOfMeasure)
  toUom!: UnitOfMeasure;

  @IsNotEmpty()
  @IsString()
  conversionFactor!: string; // Decimal multiplier string
}

export class ConvertUnitQueryDto {
  @IsNotEmpty()
  @IsString()
  materialId!: string;

  @IsNotEmpty()
  @IsString()
  quantity!: string;

  @IsNotEmpty()
  @IsEnum(UnitOfMeasure)
  fromUom!: UnitOfMeasure;

  @IsNotEmpty()
  @IsEnum(UnitOfMeasure)
  toUom!: UnitOfMeasure;
}
