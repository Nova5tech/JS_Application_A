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

export enum PaymentMethod {
  CASH = 'CASH',
  CHEQUE = 'CHEQUE',
  NEFT = 'NEFT',
  RTGS = 'RTGS',
  UPI = 'UPI'
}

export enum ChequeStatus {
  PENDING = 'PENDING',
  DEPOSITED = 'DEPOSITED',
  CLEARED = 'CLEARED',
  BOUNCED = 'BOUNCED',
  CANCELLED = 'CANCELLED'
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
  paymentMethod?: PaymentMethod;
  instrumentDate?: string;
  idempotencyKey?: string;
  partyId?: string;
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
  bankLedgerId?: string;
  bankLedgerName?: string;
  particulars: string;
  amount: string;
  direction?: 'DEPOSIT' | 'WITHDRAWAL';
  voucherType: VoucherType;
  statementDate?: string;
  clearanceDate?: string;
  isReconciled: boolean;
  notes?: string;
}

export interface BrsSummaryDto {
  bankLedgerId: string;
  bankLedgerName: string;
  bookBalance: string;
  bankStatementBalance: string;
  unclearedDeposits: string;
  outstandingCheques: string;
  reconciliationDifference: string;
  records: BrsRecordDto[];
}

export interface ChequeRecordDto {
  id: string;
  companyId: string;
  voucherId: string;
  voucherNumber: string;
  voucherType: VoucherType;
  partyId?: string;
  partyName: string;
  partyLedgerId?: string;
  bankLedgerId: string;
  bankName: string;
  chequeNumber: string;
  chequeDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  amount: string;
  status: ChequeStatus;
  bounceReason?: string;
  bounceCharges?: string;
  reversalVoucherId?: string;
  clearedAt?: string;
  bouncedAt?: string;
  createdAt: string;
}

export interface BankAccountMasterDto {
  id: string;
  companyId: string;
  ledgerId: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branch?: string;
  openingBalance: string;
  currentBalance: string;
  isActive: boolean;
}

export interface GstRateMasterDto {
  id: string;
  code: string;
  name: string;
  ratePercent: number;
  cgstPercent: number;
  sgstPercent: number;
  igstPercent: number;
}
