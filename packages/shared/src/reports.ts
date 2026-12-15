export interface FinancialScheduleLineDto {
  code: string;
  name: string;
  amount: number;
  notes?: string;
}

export interface ProfitAndLossStatementDto {
  companyId: string;
  financialYearId: string;
  fromDate: string;
  toDate: string;
  
  // Income
  salesRevenue: number;
  otherOperatingIncome: number;
  totalIncome: number;
  
  // Direct Quarry & Production Costs
  openingStockValue: number;
  rawBouldersCost: number;
  crushingPowerCost: number;
  dieselFuelCost: number;
  wearPartsAndMaintenanceCost: number;
  directWagesAndLabour: number;
  lessClosingStockValue: number;
  totalDirectCosts: number;
  
  // Gross Profit
  grossProfit: number;
  grossProfitMarginPercent: number;
  
  // Indirect / Administrative Expenses
  administrativeExpenses: number;
  depreciationPlantAndMachinery: number;
  financeCostsAndBankCharges: number;
  totalIndirectExpenses: number;
  
  // Net Profit
  netProfitBeforeTax: number;
  netProfitMarginPercent: number;
}

export interface BalanceSheetDto {
  companyId: string;
  financialYearId: string;
  asOfDate: string;
  
  // Liabilities
  partnersCapital: number;
  retainedEarnings: number;
  termLoansAndBorrowings: number;
  sundryCreditors: number;
  statutoryDuesAndTaxesPayable: number;
  otherCurrentLiabilities: number;
  totalLiabilities: number;
  
  // Assets
  fixedAssetsNet: number;
  closingStockValue: number;
  sundryDebtors: number;
  cashAndBankBalances: number;
  loansAdvancesAndGstItc: number;
  totalAssets: number;
  
  // Invariant Verification
  difference: number;
  isBalanced: boolean;
}

export interface StockValuationItemDto {
  materialId: string;
  materialName: string;
  category: string;
  uom: string;
  currentQuantity: number;
  valuationRate: number;
  totalValue: number;
}

export interface StockValuationReportDto {
  companyId: string;
  asOfDate: string;
  items: StockValuationItemDto[];
  totalInventoryValue: number;
}
