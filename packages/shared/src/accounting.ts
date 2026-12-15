export enum VoucherType {
  RECEIPT = 'RECEIPT',
  PAYMENT = 'PAYMENT',
  CONTRA = 'CONTRA',
  JOURNAL = 'JOURNAL',
  SALES = 'SALES',
  PURCHASE = 'PURCHASE'
}

export enum VoucherStatus {
  DRAFT = 'DRAFT',
  POSTED = 'POSTED',
  CANCELLED = 'CANCELLED'
}

export enum LedgerGroupType {
  ASSETS = 'ASSETS',
  LIABILITIES = 'LIABILITIES',
  EQUITY = 'EQUITY',
  INCOME = 'INCOME',
  EXPENSES = 'EXPENSES'
}

export interface VoucherLineDto {
  id?: string;
  ledgerId: string;
  ledgerName?: string;
  ledgerCode?: string;
  debit: string; // Decimal string e.g. "12500.00"
  credit: string; // Decimal string e.g. "0.00"
  narration?: string;
  lineOrder?: number;
}

export interface VoucherDto {
  id: string;
  companyId: string;
  financialYearId: string;
  voucherType: VoucherType;
  voucherNumber: string;
  voucherDate: string; // YYYY-MM-DD
  narration?: string;
  referenceNo?: string;
  status: VoucherStatus;
  totalAmount: string;
  lines: VoucherLineDto[];
  createdBy?: string;
  createdAt: string;
}

export interface DayBookItemDto {
  voucherId: string;
  voucherNumber: string;
  voucherType: VoucherType;
  voucherDate: string;
  particulars: string;
  totalDebit: string;
  totalCredit: string;
  narration?: string;
}

export interface LedgerStatementLineDto {
  voucherId: string;
  voucherNumber: string;
  voucherType: VoucherType;
  date: string;
  particulars: string;
  debit: string;
  credit: string;
  runningBalance: string;
  balanceType: 'DR' | 'CR';
}

export interface TrialBalanceItemDto {
  ledgerId: string;
  ledgerCode: string;
  ledgerName: string;
  groupName: string;
  category: LedgerGroupType;
  openingDebit: string;
  openingCredit: string;
  movementDebit: string;
  movementCredit: string;
  closingDebit: string;
  closingCredit: string;
}

export interface BrsRecordDto {
  id: string;
  voucherId: string;
  voucherNumber: string;
  voucherDate: string;
  particulars: string;
  amount: string;
  voucherType: VoucherType;
  statementDate?: string;
  clearanceDate?: string;
  isReconciled: boolean;
  notes?: string;
}
