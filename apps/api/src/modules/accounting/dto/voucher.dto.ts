import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import { VoucherType, PaymentMethod } from '@quarrybooks/shared';

export class VoucherLineInputDto {
  @IsNotEmpty({ message: 'Ledger ID is required' })
  @IsString()
  ledgerId!: string;

  @IsNotEmpty({ message: 'Debit amount is required' })
  @IsString()
  debit!: string; // Decimal string e.g. "12500.00"

  @IsNotEmpty({ message: 'Credit amount is required' })
  @IsString()
  credit!: string; // Decimal string e.g. "0.00"

  @IsOptional()
  @IsString()
  narration?: string;
}

export class CreateVoucherDto {
  @IsNotEmpty({ message: 'Company ID is required' })
  @IsString()
  companyId!: string;

  @IsNotEmpty({ message: 'Financial Year ID is required' })
  @IsString()
  financialYearId!: string;

  @IsNotEmpty({ message: 'Voucher type is required' })
  @IsEnum(VoucherType, {
    message: 'Voucher type must be RECEIPT, PAYMENT, CONTRA, JOURNAL, SALES, or PURCHASE'
  })
  voucherType!: VoucherType;

  @IsNotEmpty({ message: 'Voucher date is required (YYYY-MM-DD)' })
  @IsString()
  voucherDate!: string;

  @IsOptional()
  @IsString()
  narration?: string;

  @IsOptional()
  @IsString()
  referenceNo?: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsString()
  instrumentDate?: string;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @IsOptional()
  @IsString()
  partyId?: string;

  @IsOptional()
  chequeDetails?: {
    chequeNumber: string;
    chequeDate: string;
    dueDate?: string;
    bankName: string;
    partyName?: string;
  };

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VoucherLineInputDto)
  lines!: VoucherLineInputDto[];
}

export class VoucherFilterDto {
  @IsOptional()
  @IsString()
  companyId?: string;

  @IsOptional()
  @IsEnum(VoucherType)
  voucherType?: VoucherType;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
