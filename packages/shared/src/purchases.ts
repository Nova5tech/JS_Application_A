export interface PurchaseBillLineDto {
  id?: string;
  materialId: string;
  materialName: string;
  hsnCode: string;
  quantity: number;
  uom: string;
  unitRate: number;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalAmount: number;
}

export interface PurchaseBillDto {
  id: string;
  companyId: string;
  billNumber: string;
  supplierInvoiceNumber: string;
  supplierInvoiceDate: string;
  billDate: string;
  dueDate: string;
  supplierPartyId: string;
  supplierName: string;
  supplierGstin?: string;
  isInterstate: boolean;
  inwardSlipId?: string;
  subtotalTaxable: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  creditDays: number;
  status: 'POSTED' | 'CANCELLED';
  remarks?: string;
  lines: PurchaseBillLineDto[];
  createdAt: string;
}

export interface CreatePurchaseBillDto {
  companyId: string;
  supplierInvoiceNumber: string;
  supplierInvoiceDate: string;
  billDate: string;
  supplierPartyId: string;
  supplierName: string;
  supplierGstin?: string;
  isInterstate?: boolean;
  inwardSlipId?: string;
  creditDays?: number;
  remarks?: string;
  lines: {
    materialId: string;
    materialName: string;
    hsnCode: string;
    quantity: number;
    uom?: string;
    unitRate: number;
    gstRatePercent: number; // e.g. 5, 12, 18
  }[];
}

export interface AllocateSupplierPaymentDto {
  companyId: string;
  paymentVoucherId: string;
  allocationDate: string;
  allocations: {
    purchaseBillId: string;
    amount: number;
  }[];
}

export interface CreditorAgeingItemDto {
  supplierPartyId: string;
  supplierName: string;
  supplierGstin?: string;
  creditDays: number;
  currentBalance: number;
  bucket0To30: number;
  bucket31To60: number;
  bucket61To90: number;
  bucket90Plus: number;
  totalOutstanding: number;
  overdueBillsCount: number;
}

export interface DueThisWeekItemDto {
  purchaseBillId: string;
  billNumber: string;
  supplierInvoiceNumber: string;
  supplierName: string;
  dueDate: string;
  balanceAmount: number;
  daysRemaining: number;
  status: string;
}

export interface Gstr1B2BInvoiceDto {
  invoiceNumber: string;
  invoiceDate: string;
  customerGstin: string;
  customerName: string;
  placeOfSupply: string;
  isInterstate: boolean;
  taxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  invoiceValue: number;
}

export interface Gstr1SummaryDto {
  companyId: string;
  periodFrom: string;
  periodTo: string;
  b2bInvoices: Gstr1B2BInvoiceDto[];
  totalB2BCount: number;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalInvoiceValue: number;
}

export interface Gstr3bSummaryDto {
  companyId: string;
  periodFrom: string;
  periodTo: string;
  outwardTaxableSupplies: {
    taxableValue: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
  };
  eligibleItcInwardSupplies: {
    taxableValue: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalItc: number;
  };
  netTaxPayableInCash: {
    cgst: number;
    sgst: number;
    igst: number;
    totalNetPayable: number;
  };
}

export interface HsnLineDto {
  hsnCode: string;
  description: string;
  uom: string;
  totalQuantity: number;
  totalTaxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
}

export interface HsnSummaryDto {
  companyId: string;
  periodFrom: string;
  periodTo: string;
  lines: HsnLineDto[];
  grandTaxableValue: number;
  grandTaxAmount: number;
}
