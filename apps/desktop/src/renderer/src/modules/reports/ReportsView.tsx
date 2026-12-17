import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Download,
  RefreshCw,
  Printer,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  Button,
  Card,
  Tabs,
  Badge,
  KpiCard,
  DataTable,
  Input,
  Select,
  PageHeader,
  Column
} from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';

type ReportTabId =
  | 'trial_balance'
  | 'pnl'
  | 'balancesheet'
  | 'cash_book'
  | 'bank_book'
  | 'ledger_stmt'
  | 'sales_analysis'
  | 'purchase_analysis'
  | 'gstr3b'
  | 'gstr1'
  | 'hsn'
  | 'tds'
  | 'stock';

const formatINR = (val: number | string | undefined): string => {
  const num = typeof val === 'string' ? parseFloat(val) : Number(val || 0);
  if (isNaN(num)) return '₹0.00';
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export interface ReportsViewProps {
  initialTab?: ReportTabId;
  workspaceMode?: 'all' | 'tax';
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  initialTab = 'trial_balance',
  workspaceMode = 'all'
}) => {
  const { company, activeFY } = useCompany();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';

  const [activeTab, setActiveTab] = useState<ReportTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [fromDate, setFromDate] = useState(activeFY?.startDate || '2026-04-01');
  const [toDate, setToDate] = useState(activeFY?.endDate || '2027-03-31');

  const [ledgers, setLedgers] = useState<Array<{ id: string; code: string; name: string; groupId: string }>>([]);
  const [selectedLedgerId, setSelectedLedgerId] = useState('');
  const [selectedBankId, setSelectedBankId] = useState('');

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<Array<{ id: string; code: string; name: string; groupId: string }>>('masters/ledgers', { companyId })
      .then((list) => {
        if (Array.isArray(list)) {
          setLedgers(list);
          if (list.length > 0 && !selectedLedgerId) setSelectedLedgerId(list[0].id);
          const firstBank = list.find((l) => l.groupId === '40000000-0000-0000-0000-000000000002');
          if (firstBank && !selectedBankId) setSelectedBankId(firstBank.id);
        }
      })
      .catch(() => {});
  }, [companyId, selectedLedgerId, selectedBankId]);

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setData(null);
    try {
      let res: any = null;
      if (activeTab === 'trial_balance') {
        res = await apiClient.get('accounting/trial-balance', { companyId });
      } else if (activeTab === 'pnl') {
        res = await apiClient.get('reports/pnl', { companyId, fromDate, toDate });
      } else if (activeTab === 'balancesheet') {
        res = await apiClient.get('reports/balancesheet', { companyId, asOfDate: toDate });
      } else if (activeTab === 'cash_book') {
        res = await apiClient.get('accounting/cash-book', { companyId, startDate: fromDate, endDate: toDate });
      } else if (activeTab === 'bank_book') {
        res = await apiClient.get('accounting/bank-book', {
          companyId,
          bankLedgerId: selectedBankId || undefined,
          startDate: fromDate,
          endDate: toDate
        });
      } else if (activeTab === 'ledger_stmt' && selectedLedgerId) {
        res = await apiClient.get(`accounting/ledger-statement/${selectedLedgerId}`, {
          startDate: fromDate,
          endDate: toDate
        });
      } else if (activeTab === 'sales_analysis') {
        res = await apiClient.get('reports/sales-analysis', { companyId, fromDate, toDate });
      } else if (activeTab === 'purchase_analysis') {
        res = await apiClient.get('reports/purchase-analysis', { companyId, fromDate, toDate });
      } else if (activeTab === 'gstr3b') {
        res = await apiClient.get('purchases/reports/gstr3b', { companyId, fromDate, toDate });
      } else if (activeTab === 'gstr1') {
        res = await apiClient.get('purchases/reports/gstr1', { companyId, fromDate, toDate });
      } else if (activeTab === 'hsn') {
        res = await apiClient.get('purchases/reports/hsn-summary', { companyId, fromDate, toDate });
      } else if (activeTab === 'tds') {
        res = await apiClient.get('purchases/reports/tds', { companyId, fromDate, toDate });
      } else if (activeTab === 'stock') {
        res = await apiClient.get('reports/stock-valuation', { companyId, asOfDate: toDate });
      }
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Could not load report data.');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, companyId, fromDate, toDate, selectedLedgerId, selectedBankId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    if (activeTab === 'pnl' || activeTab === 'balancesheet' || activeTab === 'stock') {
      try {
        const csvData = await apiClient.get<string>('reports/export', {
          companyId,
          reportType: activeTab
        });
        const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `QuarryBooks_${activeTab}_${toDate}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        return;
      } catch {
        // Fallback below
      }
    }

    // Generic JSON -> CSV export for all other reports
    if (!data) return;
    const rows: string[] = [`QUARRYBOOKS REPORT: ${activeTab.toUpperCase()}`, `Period: ${fromDate} to ${toDate}`, ''];
    const arr = Array.isArray(data)
      ? data
      : data.items || data.lines || data.b2bInvoices || data.records || data.byParty || [];
    if (Array.isArray(arr) && arr.length > 0) {
      const headers = Object.keys(arr[0]);
      rows.push(headers.join(','));
      arr.forEach((row: any) => {
        rows.push(headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','));
      });
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `QuarryBooks_${activeTab}_${toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const allReportTabs = [
    { id: 'trial_balance', label: 'Trial Balance' },
    { id: 'pnl', label: 'Income & Expenses (P&L)' },
    { id: 'balancesheet', label: 'Balance Sheet' },
    { id: 'cash_book', label: 'Cash Book' },
    { id: 'bank_book', label: 'Bank Book' },
    { id: 'ledger_stmt', label: 'Account Ledger' },
    { id: 'sales_analysis', label: 'Sales Analysis' },
    { id: 'purchase_analysis', label: 'Purchase Analysis' },
    { id: 'gstr3b', label: 'GSTR-3B' },
    { id: 'gstr1', label: 'GSTR-1' },
    { id: 'hsn', label: 'HSN Summary' },
    { id: 'tds', label: 'TDS Register' },
    { id: 'stock', label: 'Stock Valuation' }
  ];

  const taxTabs = [
    { id: 'gstr1', label: 'GSTR-1 Summary' },
    { id: 'gstr3b', label: 'GSTR-3B Summary' },
    { id: 'hsn', label: 'HSN Summary' },
    { id: 'tds', label: 'TDS Register' },
    { id: 'sales_analysis', label: 'GST Sales Register' },
    { id: 'purchase_analysis', label: 'GST Purchase Register' }
  ];

  const reportTabs = workspaceMode === 'tax' ? taxTabs : allReportTabs;

  const bankLedgers = ledgers.filter((l) => l.groupId === '40000000-0000-0000-0000-000000000002');

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader
        title={workspaceMode === 'tax' ? 'Tax Management' : 'Reports'}
        subtitle={
          workspaceMode === 'tax'
            ? 'Manage GST Sales & Purchase Registers, GSTR-1, GSTR-3B, HSN Summary, and TDS Register.'
            : 'Financial Reports, Sales & Purchase Reports, Cash/Bank Books, Account Ledgers, and GST/Stock Summaries.'
        }
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" icon={<Printer className="w-3.5 h-3.5" />} onClick={() => window.print()}>
              Print / PDF
            </Button>
            <Button variant="primary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCsv}>
              Export Excel / CSV
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <Input label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <Input label="To / As-Of Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          {activeTab === 'ledger_stmt' && (
            <Select
              label="Select Account Ledger"
              value={selectedLedgerId}
              onChange={(e) => setSelectedLedgerId(e.target.value)}
              options={ledgers.map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))}
            />
          )}
          {activeTab === 'bank_book' && (
            <Select
              label="Select Bank Account"
              value={selectedBankId}
              onChange={(e) => setSelectedBankId(e.target.value)}
              options={bankLedgers.map((b) => ({ value: b.id, label: b.name }))}
            />
          )}
          <Button variant="outline" size="sm" icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />} onClick={loadReport}>
            Refresh Report
          </Button>
        </div>
      </Card>

      <Tabs tabs={reportTabs} activeTab={activeTab} onChange={(id) => setActiveTab(id as ReportTabId)} />

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading && <div className="py-12 text-center text-xs text-gray-500">Generating report...</div>}

      {/* TRIAL BALANCE */}
      {!isLoading && activeTab === 'trial_balance' && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard title="Total Closing Debit" value={formatINR(data.totalDebit)} variant="blue" />
            <KpiCard title="Total Closing Credit" value={formatINR(data.totalCredit)} variant="purple" />
            <KpiCard
              title="Trial Balance Status"
              value={data.isBalanced ? 'Balanced (₹0.00 Diff)' : 'Out of Balance'}
              variant={data.isBalanced ? 'success' : 'danger'}
              icon={data.isBalanced ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            />
          </div>
          <Card className="p-0 overflow-hidden">
            <DataTable
              columns={[
                { header: 'Code', render: (r: any) => <span className="font-mono text-xs">{r.ledgerCode}</span> },
                { header: 'Account Ledger', render: (r: any) => <span className="font-medium text-xs">{r.ledgerName}</span> },
                { header: 'Group', render: (r: any) => <span className="text-xs text-gray-500">{r.groupName}</span> },
                { header: 'Closing Debit', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.closingDebit)}</span> },
                { header: 'Closing Credit', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.closingCredit)}</span> }
              ]}
              data={data.items || []}
              keyExtractor={(r: any) => String(r.ledgerId || r.ledgerCode)}
            />
          </Card>
        </div>
      )}

      {/* PROFIT & LOSS */}
      {!isLoading && activeTab === 'pnl' && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <KpiCard title="Total Income" value={formatINR(data.totalIncome)} variant="blue" />
            <KpiCard title="Direct Costs" value={formatINR(data.totalDirectCosts)} variant="warning" />
            <KpiCard title="Gross Profit" value={formatINR(data.grossProfit)} subtitle={`${data.grossProfitMarginPercent}% margin`} variant="success" />
            <KpiCard title="Net Profit Before Tax" value={formatINR(data.netProfitBeforeTax)} subtitle={`${data.netProfitMarginPercent}% margin`} variant={data.netProfitBeforeTax >= 0 ? 'success' : 'danger'} />
          </div>
          <Card className="p-5">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-qbgray-border">
                <tr><td className="py-2 font-semibold">Sales Revenue (Finished Aggregates)</td><td className="py-2 text-right font-mono">{formatINR(data.salesRevenue)}</td></tr>
                <tr><td className="py-2">Opening Stock Value</td><td className="py-2 text-right font-mono">{formatINR(data.openingStockValue)}</td></tr>
                <tr><td className="py-2">Raw Stone Boulders Cost</td><td className="py-2 text-right font-mono">{formatINR(data.rawBouldersCost)}</td></tr>
                <tr><td className="py-2">Crushing Power & Diesel</td><td className="py-2 text-right font-mono">{formatINR((data.crushingPowerCost || 0) + (data.dieselFuelCost || 0))}</td></tr>
                <tr><td className="py-2">Spares, Maintenance & Direct Wages</td><td className="py-2 text-right font-mono">{formatINR((data.wearPartsAndMaintenanceCost || 0) + (data.directWagesAndLabour || 0))}</td></tr>
                <tr><td className="py-2">Less: Closing Stock Value</td><td className="py-2 text-right font-mono text-emerald-700">({formatINR(data.lessClosingStockValue)})</td></tr>
                <tr className="bg-gray-50 font-bold"><td className="py-2.5">Gross Profit</td><td className="py-2.5 text-right font-mono">{formatINR(data.grossProfit)}</td></tr>
                <tr><td className="py-2">Indirect Expenses (Admin, Depreciation, Finance)</td><td className="py-2 text-right font-mono">{formatINR(data.totalIndirectExpenses)}</td></tr>
                <tr className="bg-blue-50 font-bold text-sm"><td className="py-3">Net Profit Before Tax</td><td className="py-3 text-right font-mono text-blue-800">{formatINR(data.netProfitBeforeTax)}</td></tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* BALANCE SHEET */}
      {!isLoading && activeTab === 'balancesheet' && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard title="Total Assets" value={formatINR(data.totalAssets)} variant="blue" />
            <KpiCard title="Total Liabilities & Capital" value={formatINR(data.totalLiabilities)} variant="purple" />
            <KpiCard title="Balance Check" value={data.isBalanced ? 'Balanced' : `Diff: ${formatINR(data.difference)}`} variant={data.isBalanced ? 'success' : 'danger'} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-4">
              <h4 className="font-bold text-xs uppercase text-gray-500 mb-3">Capital & Liabilities</h4>
              <table className="w-full text-xs divide-y divide-qbgray-border">
                <tbody>
                  <tr><td className="py-2">Partners Capital Account</td><td className="py-2 text-right font-mono">{formatINR(data.partnersCapital)}</td></tr>
                  <tr><td className="py-2">Retained Earnings & Current Profit</td><td className="py-2 text-right font-mono">{formatINR(data.retainedEarnings)}</td></tr>
                  <tr><td className="py-2">Term Loans & Borrowings</td><td className="py-2 text-right font-mono">{formatINR(data.termLoansAndBorrowings)}</td></tr>
                  <tr><td className="py-2">Sundry Creditors (Payables)</td><td className="py-2 text-right font-mono">{formatINR(data.sundryCreditors)}</td></tr>
                  <tr><td className="py-2">Statutory Dues (GST / TDS)</td><td className="py-2 text-right font-mono">{formatINR(data.statutoryDuesAndTaxesPayable)}</td></tr>
                  <tr className="font-bold bg-gray-50"><td className="py-2.5">Total Liabilities</td><td className="py-2.5 text-right font-mono">{formatINR(data.totalLiabilities)}</td></tr>
                </tbody>
              </table>
            </Card>
            <Card className="p-4">
              <h4 className="font-bold text-xs uppercase text-gray-500 mb-3">Assets</h4>
              <table className="w-full text-xs divide-y divide-qbgray-border">
                <tbody>
                  <tr><td className="py-2">Net Fixed Assets (Plant & Vehicles)</td><td className="py-2 text-right font-mono">{formatINR(data.fixedAssetsNet)}</td></tr>
                  <tr><td className="py-2">Closing Stock Valuation</td><td className="py-2 text-right font-mono">{formatINR(data.closingStockValue)}</td></tr>
                  <tr><td className="py-2">Sundry Debtors (Receivables)</td><td className="py-2 text-right font-mono">{formatINR(data.sundryDebtors)}</td></tr>
                  <tr><td className="py-2">Cash & Bank Balances</td><td className="py-2 text-right font-mono">{formatINR(data.cashAndBankBalances)}</td></tr>
                  <tr><td className="py-2">GST ITC & Advances</td><td className="py-2 text-right font-mono">{formatINR(data.loansAdvancesAndGstItc)}</td></tr>
                  <tr className="font-bold bg-gray-50"><td className="py-2.5">Total Assets</td><td className="py-2.5 text-right font-mono">{formatINR(data.totalAssets)}</td></tr>
                </tbody>
              </table>
            </Card>
          </div>
        </div>
      )}

      {/* CASH BOOK / BANK BOOK / LEDGER STATEMENT */}
      {!isLoading && (activeTab === 'cash_book' || activeTab === 'bank_book' || activeTab === 'ledger_stmt') && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <KpiCard title="Opening Balance" value={formatINR(data.openingBalance)} variant="default" />
            <KpiCard title="Total Debit" value={formatINR(data.totalDebitMovement)} variant="blue" />
            <KpiCard title="Total Credit" value={formatINR(data.totalCreditMovement)} variant="warning" />
            <KpiCard title="Closing Balance" value={formatINR(data.closingBalance)} variant="success" />
          </div>
          <Card className="p-0 overflow-hidden">
            <DataTable
              columns={[
                { header: 'Date', render: (r: any) => <span className="font-mono text-xs">{r.date}</span> },
                { header: 'Voucher No', render: (r: any) => <span className="font-mono font-semibold text-xs">{r.voucherNumber}</span> },
                { header: 'Type', render: (r: any) => <Badge variant="neutral">{r.voucherType}</Badge> },
                { header: 'Particulars', render: (r: any) => <span className="text-xs">{r.particulars}</span> },
                { header: 'Debit', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.debit)}</span> },
                { header: 'Credit', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.credit)}</span> },
                { header: 'Balance', align: 'right', render: (r: any) => <span className="font-mono font-bold text-xs">{formatINR(r.runningBalance)} {r.balanceType}</span> }
              ]}
              data={data.lines || []}
              keyExtractor={(r: any) => `${r.voucherId}-${r.voucherNumber}-${r.date}`}
              emptyMessage="No transactions found in this period."
            />
          </Card>
        </div>
      )}

      {/* SALES / PURCHASE ANALYSIS */}
      {!isLoading && (activeTab === 'sales_analysis' || activeTab === 'purchase_analysis') && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4">
            <h4 className="font-bold text-xs text-charcoal-900 mb-3">Party-wise Summary</h4>
            <DataTable
              columns={[
                { header: 'Party', render: (r: any) => <span className="text-xs font-medium">{r.partyName}</span> },
                { header: 'Total', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.totalValue)}</span> }
              ]}
              data={data.byParty || []}
              keyExtractor={(r: any) => String(r.partyId || r.partyName)}
              emptyMessage="No records."
            />
          </Card>
          <Card className="p-4">
            <h4 className="font-bold text-xs text-charcoal-900 mb-3">Material-wise Summary</h4>
            <DataTable
              columns={[
                { header: 'Material', render: (r: any) => <span className="text-xs font-medium">{r.materialName}</span> },
                { header: 'Qty', align: 'right', render: (r: any) => <span className="font-mono text-xs">{r.quantity} {r.uom}</span> },
                { header: 'Taxable', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.taxableValue)}</span> }
              ]}
              data={data.byMaterial || []}
              keyExtractor={(r: any) => String(r.materialId || r.materialName)}
              emptyMessage="No records."
            />
          </Card>
          <Card className="p-4">
            <h4 className="font-bold text-xs text-charcoal-900 mb-3">Month-wise Summary</h4>
            <DataTable
              columns={[
                { header: 'Month', render: (r: any) => <span className="font-mono text-xs">{r.month}</span> },
                { header: 'Total', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.totalValue)}</span> }
              ]}
              data={data.byMonth || []}
              keyExtractor={(r: any) => String(r.month)}
              emptyMessage="No records."
            />
          </Card>
        </div>
      )}

      {/* GSTR-3B */}
      {!isLoading && activeTab === 'gstr3b' && data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="Outward Tax Liability" value={formatINR(data.outwardTaxableSupplies?.totalTax)} subtitle={`Taxable: ${formatINR(data.outwardTaxableSupplies?.taxableValue)}`} variant="blue" />
          <KpiCard title="Eligible Input Tax Credit (ITC)" value={formatINR(data.eligibleItcInwardSupplies?.totalItc)} subtitle={`Taxable: ${formatINR(data.eligibleItcInwardSupplies?.taxableValue)}`} variant="success" />
          <KpiCard title="Net GST Payable in Cash" value={formatINR(data.netTaxPayableInCash?.totalNetPayable)} variant="warning" />
        </div>
      )}

      {/* GSTR-1 */}
      {!isLoading && activeTab === 'gstr1' && data && (
        <Card className="p-0 overflow-hidden">
          <DataTable
            columns={[
              { header: 'Invoice No', render: (r: any) => <span className="font-mono text-xs font-semibold">{r.invoiceNumber}</span> },
              { header: 'Date', render: (r: any) => <span className="font-mono text-xs">{r.invoiceDate}</span> },
              { header: 'Customer', render: (r: any) => <span className="text-xs">{r.customerName}</span> },
              { header: 'GSTIN', render: (r: any) => <span className="font-mono text-xs">{r.customerGstin}</span> },
              { header: 'Taxable', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.taxableValue)}</span> },
              { header: 'Invoice Value', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.invoiceValue)}</span> }
            ]}
            data={data.b2bInvoices || []}
            keyExtractor={(r: any) => String(r.invoiceNumber)}
            emptyMessage="No outward GST invoices in this period."
          />
        </Card>
      )}

      {/* HSN SUMMARY */}
      {!isLoading && activeTab === 'hsn' && data && (
        <Card className="p-0 overflow-hidden">
          <DataTable
            columns={[
              { header: 'HSN Code', render: (r: any) => <span className="font-mono text-xs font-semibold">{r.hsnCode}</span> },
              { header: 'Description', render: (r: any) => <span className="text-xs">{r.description}</span> },
              { header: 'Qty', align: 'right', render: (r: any) => <span className="font-mono text-xs">{r.totalQuantity} {r.uom}</span> },
              { header: 'Taxable Value', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.totalTaxableValue)}</span> },
              { header: 'Total Tax', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.totalTaxAmount)}</span> }
            ]}
            data={data.lines || []}
            keyExtractor={(r: any) => `${r.hsnCode}-${r.description}`}
            emptyMessage="No HSN summary rows found."
          />
        </Card>
      )}

      {/* TDS REGISTER */}
      {!isLoading && activeTab === 'tds' && data && (
        <div className="space-y-4">
          <KpiCard title="Total TDS Deducted" value={formatINR(data.totalTdsDeducted)} variant="purple" />
          <Card className="p-0 overflow-hidden">
            <DataTable
              columns={[
                { header: 'Bill No', render: (r: any) => <span className="font-mono text-xs font-semibold">{r.billNumber}</span> },
                { header: 'Date', render: (r: any) => <span className="font-mono text-xs">{r.billDate}</span> },
                { header: 'Supplier', render: (r: any) => <span className="text-xs">{r.supplierName}</span> },
                { header: 'Section', render: (r: any) => <Badge variant="info">{r.tdsSection}</Badge> },
                { header: 'Taxable', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.taxableAmount)}</span> },
                { header: 'TDS Deducted', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.tdsAmount)}</span> }
              ]}
              data={data.records || []}
              keyExtractor={(r: any) => String(r.billId || r.billNumber)}
              emptyMessage="No TDS deductions recorded in this period."
            />
          </Card>
        </div>
      )}

      {/* STOCK VALUATION */}
      {!isLoading && activeTab === 'stock' && data && (
        <div className="space-y-4">
          <KpiCard title="Total Inventory Valuation" value={formatINR(data.totalInventoryValue)} variant="success" />
          <Card className="p-0 overflow-hidden">
            <DataTable
              columns={[
                { header: 'Material', render: (r: any) => <span className="text-xs font-semibold">{r.materialName}</span> },
                { header: 'Category', render: (r: any) => <Badge variant="neutral">{r.category}</Badge> },
                { header: 'Quantity', align: 'right', render: (r: any) => <span className="font-mono text-xs">{r.currentQuantity} {r.uom}</span> },
                { header: 'Rate', align: 'right', render: (r: any) => <span className="font-mono text-xs">{formatINR(r.valuationRate)}</span> },
                { header: 'Total Value', align: 'right', render: (r: any) => <span className="font-mono text-xs font-bold">{formatINR(r.totalValue)}</span> }
              ]}
              data={data.items || []}
              keyExtractor={(r: any) => String(r.materialId || r.materialName)}
              emptyMessage="No stock items found."
            />
          </Card>
        </div>
      )}
    </div>
  );
};
export default ReportsView;
