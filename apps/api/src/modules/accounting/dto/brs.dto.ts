import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class MatchBrsDto {
  @IsNotEmpty({ message: 'Voucher ID is required' })
  @IsString()
  voucherId!: string;

  @IsNotEmpty({ message: 'Clearance date is required (YYYY-MM-DD)' })
  @IsString()
  clearanceDate!: string;

  @IsOptional()
  @IsString()
  statementDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
