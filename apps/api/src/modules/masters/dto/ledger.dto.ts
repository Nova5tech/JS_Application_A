import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLedgerDto {
  @IsNotEmpty({ message: 'Company ID is required' })
  @IsString()
  companyId!: string;

  @IsNotEmpty({ message: 'Ledger group ID is required' })
  @IsString()
  groupId!: string;

  @IsNotEmpty({ message: 'Ledger code is required' })
  @IsString()
  code!: string;

  @IsNotEmpty({ message: 'Ledger name is required' })
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  openingBalance?: string;

  @IsOptional()
  @IsEnum(['DR', 'CR'])
  balanceType?: 'DR' | 'CR';
}

export class OpeningBalanceItemDto {
  @IsNotEmpty()
  @IsString()
  ledgerId!: string;

  @IsNotEmpty()
  @IsString()
  amount!: string; // Decimal string e.g. "150000.00"

  @IsNotEmpty()
  @IsEnum(['DR', 'CR'])
  balanceType!: 'DR' | 'CR';
}

export class ReconcileOpeningBalancesDto {
  @IsNotEmpty()
  @IsString()
  companyId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OpeningBalanceItemDto)
  items!: OpeningBalanceItemDto[];
}
