import { IsNotEmpty, IsString, IsOptional, Matches, Length } from 'class-validator';
import { GSTIN_REGEX } from '@quarrybooks/shared';

export class CreateCompanyDto {
  @IsNotEmpty({ message: 'Company name is required' })
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  tradeName?: string;

  @IsNotEmpty({ message: 'GSTIN is required' })
  @Matches(GSTIN_REGEX, { message: 'Invalid Indian GSTIN format (e.g. 37AAAAA0000A1Z5)' })
  gstin!: string;

  @IsNotEmpty({ message: 'PAN is required' })
  @Length(10, 10, { message: 'PAN must be exactly 10 characters' })
  pan!: string;

  @IsNotEmpty({ message: 'State code is required' })
  @Length(2, 2, { message: 'State code must be 2 digits (e.g. 37 for AP)' })
  stateCode!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;
}

export class CreateFinancialYearDto {
  @IsNotEmpty({ message: 'Company ID is required' })
  @IsString()
  companyId!: string;

  @IsNotEmpty({ message: 'Financial year code is required (e.g. 2026-27)' })
  @IsString()
  code!: string;

  @IsNotEmpty({ message: 'Start date is required (YYYY-MM-DD)' })
  @IsString()
  startDate!: string;

  @IsNotEmpty({ message: 'End date is required (YYYY-MM-DD)' })
  @IsString()
  endDate!: string;
}

export class LockPeriodDto {
  @IsNotEmpty()
  isLocked!: boolean;
}
