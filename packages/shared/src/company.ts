export interface CompanyDto {
  id: string;
  name: string;
  tradeName?: string;
  gstin: string;
  pan: string;
  stateCode: string;
  phone?: string;
  email?: string;
  address?: string;
  currency: string;
}

export interface FinancialYearDto {
  id: string;
  companyId: string;
  code: string; // e.g. '2026-27'
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isCurrent: boolean;
  isLocked: boolean;
  lockedAt?: string;
  lockedBy?: string;
}
