import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsOptional,
  Matches,
  IsInt,
  Min,
  IsBoolean
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  PartyType,
  GSTIN_REGEX,
  PAN_REGEX,
  normalizeGSTIN,
  normalizePAN
} from '@quarrybooks/shared';

export class CreatePartyDto {
  @IsNotEmpty({ message: 'Company ID is required' })
  @IsString()
  companyId!: string;

  @IsNotEmpty({ message: 'Party type is required' })
  @IsEnum(PartyType, { message: 'Party type must be CUSTOMER, SUPPLIER, or TRANSPORTER' })
  partyType!: PartyType;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim().toUpperCase() : value
  )
  partyCode?: string;

  @IsNotEmpty({ message: 'Party name is required' })
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name!: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value
  )
  tradeName?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const clean = normalizeGSTIN(value);
    return clean === '' ? undefined : clean;
  })
  @Matches(GSTIN_REGEX, { message: 'Invalid GSTIN format. Expected 15 characters (e.g. 37AAAAJ1234A1Z5)' })
  gstin?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const clean = normalizePAN(value);
    return clean === '' ? undefined : clean;
  })
  @Matches(PAN_REGEX, { message: 'Invalid PAN format. Expected 10 alphanumeric characters (e.g. AAAAJ1234A)' })
  pan?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value
  )
  contactPerson?: string;

  @IsNotEmpty({ message: 'Phone number is required' })
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  phone!: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value
  )
  email?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value
  )
  billingAddress?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value
  )
  deliverySite?: string;

  @IsOptional()
  @IsString()
  creditLimit?: string; // Decimal string e.g. "500000.00"

  @IsOptional()
  @IsInt()
  @Min(0, { message: 'Credit days cannot be negative' })
  creditDays?: number;

  @IsOptional()
  @IsString()
  openingBalance?: string;

  @IsOptional()
  balanceType?: 'DR' | 'CR';

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
