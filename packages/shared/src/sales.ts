export enum InvoicePaymentStatus {
  UNPAID = 'UNPAID',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID'
}

export interface SalesInvoiceLineDto {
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

export interface SalesInvoiceDto {
  id: string;
  companyId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  customerPartyId: string;
  customerName: string;
  customerGstin?: string;
  placeOfSupply: string;
  isInterstate: boolean;
  vehicleNumber: string;
  driverName?: string;
  destinationSite?: string;
  ewayBillNumber?: string;
  weighbridgeSlipId?: string;
  challanId?: string;
  subtotalTaxable: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: InvoicePaymentStatus;
  creditDays: number;
  status: 'POSTED' | 'CANCELLED';
  remarks?: string;
  lines: SalesInvoiceLineDto[];
  createdAt: string;
}

export interface CreateSalesInvoiceDto {
  companyId: string;
  invoiceDate: string;
  customerPartyId: string;
  customerName: string;
  customerGstin?: string;
  placeOfSupply?: string;
  isInterstate?: boolean;
  vehicleNumber: string;
  driverName?: string;
  destinationSite?: string;
  ewayBillNumber?: string;
  weighbridgeSlipId?: string;
  challanId?: string;
  creditDays?: number;
  remarks?: string;
  lines: {
    materialId: string;
    materialName: string;
    hsnCode?: string;
    quantity: number;
    uom?: string;
    unitRate: number;
    gstRatePercent: number; // e.g. 5, 12, 18
  }[];
}

export interface DeliveryChallanDto {
  id: string;
  companyId: string;
  challanNumber: string;
  dispatchDate: string;
  customerPartyId: string;
  customerName: string;
  vehicleNumber: string;
  driverName?: string;
  destinationSite: string;
  materialId: string;
  materialName: string;
  quantityDispatchedMt: number;
  grossWeightMt: number;
  tareWeightMt: number;
  netWeightMt: number;
  status: 'DISPATCHED' | 'INVOICED' | 'CANCELLED';
  idempotencyKey: string;
  salesInvoiceId?: string;
  remarks?: string;
  createdAt: string;
}

export interface CreateDeliveryChallanDto {
  companyId: string;
  dispatchDate: string;
  customerPartyId: string;
  customerName: string;
  vehicleNumber: string;
  driverName?: string;
  destinationSite: string;
  materialId: string;
  materialName: string;
  grossWeightMt: number;
  tareWeightMt: number;
  idempotencyKey: string;
  remarks?: string;
}

export interface DebtorAgeingItemDto {
  customerPartyId: string;
  customerName: string;
  customerPhone?: string;
  creditLimit: number;
  creditDays: number;
  currentBalance: number;
  bucket0To30: number;
  bucket31To60: number;
  bucket61To90: number;
  bucket90Plus: number;
  totalOutstanding: number;
  isOverdue: boolean;
  isCreditLimitExceeded: boolean;
  overdueBillsCount: number;
}

export interface DebtorOverdueAlertDto {
  customerPartyId: string;
  customerName: string;
  totalOverdue: number;
  oldestOverdueDays: number;
  unpaidInvoicesCount: number;
  phone?: string;
}
