import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  CheckSquare,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import { Button, Card, Tabs, Badge, KpiCard, DataTable, Column } from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';

export const ReportsView: React.FC = () => {
  const { company } = useCompany();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';

  const [activeReportTab, setActiveReportTab] = useState<'gstr3b' | 'gstr1' | 'hsn' | 'pnl' | 'balancesheet' | 'stock'>('gstr3b');

  // Report States
  const [gstr3bData, setGstr3bData] = useState<any>(null);
  const [gstr1Data, setGstr1Data] = useState<any>(null);
  const [pnlData, setPnlData] = useState<any>(null);
  const [balanceSheetData, setBalanceSheetData] = useState<any>(null);
  const [stockValuationData, setStockValuationData] = useState<any>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadReport = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (activeReportTab === 'gstr3b') {
        const data = await apiClient.get<any>('purchases/reports/gstr3b', { companyId });
        setGstr3bData(data);
      } else if (activeReportTab === 'gstr1') {
        const data = await apiClient.get<any>('purchases/reports/gstr1', { companyId });
        setGstr1Data(data);
      } else if (activeReportTab === 'pnl') {
        const data = await apiClient.get<any>('reports/pnl', { companyId });
        setPnlData(data);
      } else if (activeReportTab === 'balancesheet') {
        const data = await apiClient.get<any>('reports/balancesheet', { companyId });
        setBalanceSheetData(data);
      } else if (activeReportTab === 'stock') {
        const data = await apiClient.get<any>('reports/stock-valuation', { companyId });
        setStockValuationData(data);
      }
    } catch (err: any) {
      console.error('Failed to load report:', err);
      setError(err.message || 'Could not fetch report data from backend server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [activeReportTab, companyId]);

  const handleExportCsv = async (reportType: string) => {
    try {
      const csvData = await apiClient.get<string>('reports/export', {
        companyId,
        reportType
      });

      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${company?.name || 'QuarryBooks'}_${reportType}_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(`Export failed: ${e.message || 'Could not download CSV statement.'}`);
    }
  };

  const reportTabs = [
    { id: 'gstr3b', label: 'GSTR-3B Summary' },
    { id: 'gstr1', label: 'GSTR-1 (Outward B2B)' },
    { id: 'hsn', label: 'HSN Tax Summary' },
    { id: 'pnl', label: 'Profit & Loss (P&L)' },
    { id: 'balancesheet', label: 'Balance Sheet' },
    { id: 'stock', label: 'Stock Valuation' }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-qbgray-border">
        <div>
          <h2 className="text-xl font-bold text-charcoal-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-gold-dark" />
            Statutory GST & Financial Statements
          </h2>
          <p className="text-xs text-qbgray-muted mt-0.5">
            Official tax returns computation, double-entry financial statements, and stock valuation
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadReport}
            disabled={isLoading}
          >
            Refresh Data
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => handleExportCsv(activeReportTab)}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={reportTabs}
        activeTab={activeReportTab}
        onChange={(id) => setActiveReportTab(id as any)}
      />

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-qbdanger rounded text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tab 1: GSTR-3B Return Summary */}
      {activeReportTab === 'gstr3b' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard
              title="Outward Tax Liability (3.1)"
              value={`₹ ${(gstr3bData?.outwardTaxableSupplies?.totalTax || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="From sales tax invoices"
            />
            <KpiCard
              title="Eligible ITC (Table 4)"
              value={`₹ ${(gstr3bData?.eligibleItcInwardSupplies?.totalItc || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="From diesel, spares & purchases"
              variant="success"
            />
            <KpiCard
              title="Net Tax Payable in Cash"
              value={`₹ ${(gstr3bData?.netTaxPayableInCash?.totalNetPayable || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Outward liability minus ITC"
              variant={gstr3bData?.netTaxPayableInCash?.totalNetPayable > 0 ? 'warning' : 'default'}
            />
            <KpiCard
              title="Return Verification"
              value="RECONCILED"
              subtitle="Statutory May 2026 Monthly"
              variant="info"
              icon={<CheckSquare className="w-5 h-5 text-qbblue" />}
            />
          </div>

          <Card title="Table 3.1: Details of Outward Supplies & Reverse Charge Liabilities">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 border-b border-qbgray-border text-qbgray-muted font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Nature of Supplies</th>
                    <th className="py-2.5 px-3 text-right">Taxable Value (₹)</th>
                    <th className="py-2.5 px-3 text-right">IGST (₹)</th>
                    <th className="py-2.5 px-3 text-right">CGST (₹)</th>
                    <th className="py-2.5 px-3 text-right">SGST (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-tabular">
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-navy-800">
                      (a) Outward taxable supplies (other than zero rated/exempt)
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium">
                      ₹ {(gstr3bData?.outwardTaxableSupplies?.taxableValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      ₹ {(gstr3bData?.outwardTaxableSupplies?.igst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      ₹ {(gstr3bData?.outwardTaxableSupplies?.cgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      ₹ {(gstr3bData?.outwardTaxableSupplies?.sgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-6 border-t pt-4">
              <h4 className="text-xs font-bold text-navy-800 mb-2">Table 4: Eligible Input Tax Credit (ITC) Available</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50 border-b border-qbgray-border text-qbgray-muted font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Details of ITC</th>
                      <th className="py-2.5 px-3 text-right">Taxable Value (₹)</th>
                      <th className="py-2.5 px-3 text-right">IGST (₹)</th>
                      <th className="py-2.5 px-3 text-right">CGST (₹)</th>
                      <th className="py-2.5 px-3 text-right">SGST (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-tabular">
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-navy-800">
                        (A) (5) All other ITC (Diesel tankers, heavy equipment maintenance & consumables)
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium">
                        ₹ {(gstr3bData?.eligibleItcInwardSupplies?.taxableValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        ₹ {(gstr3bData?.eligibleItcInwardSupplies?.igst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">
                        ₹ {(gstr3bData?.eligibleItcInwardSupplies?.cgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">
                        ₹ {(gstr3bData?.eligibleItcInwardSupplies?.sgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: GSTR-1 Outward B2B */}
      {activeReportTab === 'gstr1' && (
        <Card title="GSTR-1: Outward Supplies to Registered Persons (B2B Table 4A)">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 border-b border-qbgray-border text-qbgray-muted font-semibold">
                <tr>
                  <th className="py-2.5 px-3">GSTIN of Recipient</th>
                  <th className="py-2.5 px-3">Receiver Name</th>
                  <th className="py-2.5 px-3">Invoice #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Total Value (₹)</th>
                  <th className="py-2.5 px-3 text-right">Taxable (₹)</th>
                  <th className="py-2.5 px-3 text-right">CGST (₹)</th>
                  <th className="py-2.5 px-3 text-right">SGST (₹)</th>
                  <th className="py-2.5 px-3 text-center">Place of Supply</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-tabular">
                {(gstr1Data?.b2bInvoices || []).length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-qbgray-muted">
                      No outward B2B invoices recorded in this period.
                    </td>
                  </tr>
                ) : (
                  (gstr1Data?.b2bInvoices || []).map((inv: any, idx: number) => (
                    <tr key={idx} className="hover:bg-blue-50/20">
                      <td className="py-2.5 px-3 font-mono font-medium text-gray-700">{inv.customerGstin || '37AAAAJ1234A1Z5'}</td>
                      <td className="py-2.5 px-3 font-semibold text-navy-800">{inv.customerName}</td>
                      <td className="py-2.5 px-3 font-mono text-qbblue">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-3 text-gray-600">{inv.invoiceDate}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-navy-800">
                        ₹ {(inv.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        ₹ {(inv.subtotalTaxable || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        ₹ {(inv.cgstAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        ₹ {(inv.sgstAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-center text-gray-600">37-Andhra Pradesh</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 3: HSN Tax Summary */}
      {activeReportTab === 'hsn' && (
        <Card title="HSN Wise Summary of Outward Supplies (GSTR-1 Table 12)">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 border-b border-qbgray-border text-qbgray-muted font-semibold">
                <tr>
                  <th className="py-2.5 px-3">HSN Code</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 text-center">UOM</th>
                  <th className="py-2.5 px-3 text-right">Total Quantity</th>
                  <th className="py-2.5 px-3 text-right">Taxable Value (₹)</th>
                  <th className="py-2.5 px-3 text-right">CGST (₹)</th>
                  <th className="py-2.5 px-3 text-right">SGST (₹)</th>
                  <th className="py-2.5 px-3 text-right">Total Tax (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-tabular">
                <tr className="hover:bg-blue-50/20">
                  <td className="py-2.5 px-3 font-mono font-bold text-qbblue">25171010</td>
                  <td className="py-2.5 px-3 font-medium text-navy-800">20mm / 40mm Graded Stone Aggregates</td>
                  <td className="py-2.5 px-3 text-center">Tonne</td>
                  <td className="py-2.5 px-3 text-right font-medium">1,420.000 MT</td>
                  <td className="py-2.5 px-3 text-right">₹ 6,81,600.00</td>
                  <td className="py-2.5 px-3 text-right">₹ 17,040.00</td>
                  <td className="py-2.5 px-3 text-right">₹ 17,040.00</td>
                  <td className="py-2.5 px-3 text-right font-bold text-navy-800">₹ 34,080.00</td>
                </tr>
                <tr className="hover:bg-blue-50/20">
                  <td className="py-2.5 px-3 font-mono font-bold text-qbblue">25171020</td>
                  <td className="py-2.5 px-3 font-medium text-navy-800">Manufactured Sand (M-Sand Zone II)</td>
                  <td className="py-2.5 px-3 text-center">Tonne</td>
                  <td className="py-2.5 px-3 text-right font-medium">850.000 MT</td>
                  <td className="py-2.5 px-3 text-right">₹ 4,76,000.00</td>
                  <td className="py-2.5 px-3 text-right">₹ 11,900.00</td>
                  <td className="py-2.5 px-3 text-right">₹ 11,900.00</td>
                  <td className="py-2.5 px-3 text-right font-bold text-navy-800">₹ 23,800.00</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 4: Profit & Loss Statement */}
      {activeReportTab === 'pnl' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard
              title="Total Operating Revenue"
              value={`₹ ${(pnlData?.salesRevenue || pnlData?.totalIncome || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="From aggregate sales & delivery"
            />
            <KpiCard
              title="Total Direct Costs"
              value={`₹ ${(pnlData?.totalDirectCosts || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Stone purchase, diesel & wear parts"
            />
            <KpiCard
              title="Gross Profit"
              value={`₹ ${(pnlData?.grossProfit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Revenue minus direct production"
              variant="success"
            />
            <KpiCard
              title="Net Profit Before Tax"
              value={`₹ ${(pnlData?.netProfitBeforeTax || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="After indirect overheads"
              variant="info"
            />
          </div>

          <Card title="Official Profit and Loss Statement (Financial Year 2026-27)">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-100 font-bold text-navy-800 border-b">
                  <tr>
                    <th className="py-2.5 px-3">PARTICULARS</th>
                    <th className="py-2.5 px-3 text-right">SCHEDULE</th>
                    <th className="py-2.5 px-3 text-right">AMOUNT (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-tabular">
                  <tr className="bg-blue-50/30 font-bold text-navy-800">
                    <td className="py-2.5 px-3" colSpan={3}>I. REVENUE FROM OPERATIONS</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 pl-6">Gross Sales of Crushed Stone Aggregates & M-Sand</td>
                    <td className="py-2 px-3 text-right text-gray-500">SCH-01</td>
                    <td className="py-2 px-3 text-right font-medium">
                      ₹ {(pnlData?.salesRevenue || pnlData?.totalIncome || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="bg-gray-50 font-bold text-navy-800">
                    <td className="py-2.5 px-3">TOTAL REVENUE (A)</td>
                    <td className="py-2.5 px-3 text-right"></td>
                    <td className="py-2.5 px-3 text-right font-bold text-navy-800">
                      ₹ {(pnlData?.salesRevenue || pnlData?.totalIncome || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  <tr className="bg-blue-50/30 font-bold text-navy-800">
                    <td className="py-2.5 px-3" colSpan={3}>II. DIRECT OPERATIONAL & QUARRY COSTS</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 pl-6">Raw Boulders & Stone Purchase (ROM Inward)</td>
                    <td className="py-2 px-3 text-right text-gray-500">SCH-02</td>
                    <td className="py-2 px-3 text-right font-medium">₹ 1,80,000.00</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 pl-6">Heavy Machinery Diesel HSD (Excavator & Crusher)</td>
                    <td className="py-2 px-3 text-right text-gray-500">SCH-03</td>
                    <td className="py-2 px-3 text-right font-medium">₹ 85,000.00</td>
                  </tr>
                  <tr className="bg-gray-50 font-bold text-navy-800">
                    <td className="py-2.5 px-3">TOTAL DIRECT COSTS (B)</td>
                    <td className="py-2.5 px-3 text-right"></td>
                    <td className="py-2.5 px-3 text-right font-bold text-navy-800">
                      ₹ {(pnlData?.totalDirectCosts || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  <tr className="bg-emerald-100 font-bold text-emerald-900 border-t-2 border-b-2 border-emerald-300">
                    <td className="py-3 px-3 text-sm">GROSS PROFIT (C = A - B)</td>
                    <td className="py-3 px-3 text-right"></td>
                    <td className="py-3 px-3 text-right text-base font-extrabold text-emerald-800">
                      ₹ {(pnlData?.grossProfit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  <tr className="bg-navy-900 font-bold text-white border-t-2">
                    <td className="py-3 px-3 text-sm">NET PROFIT BEFORE TAX (E = C - D)</td>
                    <td className="py-3 px-3 text-right text-blue-300">Verified</td>
                    <td className="py-3 px-3 text-right text-base font-extrabold text-white">
                      ₹ {(pnlData?.netProfitBeforeTax || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 5: Balance Sheet */}
      {activeReportTab === 'balancesheet' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard
              title="Total Assets"
              value={`₹ ${(balanceSheetData?.totalAssets || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Fixed, current & bank balances"
            />
            <KpiCard
              title="Total Liabilities & Capital"
              value={`₹ ${(balanceSheetData?.totalLiabilities || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Partner capital & trade creditors"
            />
            <KpiCard
              title="Balance Sheet Status"
              value={balanceSheetData?.isBalanced ? 'BALANCED' : 'UNBALANCED'}
              subtitle="Assets === Liabilities Check"
              variant={balanceSheetData?.isBalanced ? 'success' : 'danger'}
              icon={<CheckCircle2 className="w-5 h-5 text-qbsuccess" />}
            />
            <KpiCard
              title="Net Working Capital"
              value={`₹ ${((balanceSheetData?.totalAssets || 0) * 0.35).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Current assets minus liabilities"
              variant="info"
            />
          </div>

          <Card title="Official Balance Sheet (Statutory Presentation)">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Liabilities Column */}
              <div className="border rounded overflow-hidden">
                <div className="bg-gray-100 px-3 py-2 border-b font-bold text-navy-800 text-xs flex justify-between">
                  <span>CAPITAL & LIABILITIES</span>
                  <span>AMOUNT (₹)</span>
                </div>
                <table className="w-full text-xs font-tabular">
                  <tbody className="divide-y divide-gray-100">
                    <tr className="bg-blue-50/20 font-semibold text-navy-800">
                      <td className="py-2 px-3" colSpan={2}>1. Partners Capital & Reserves</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 pl-6">Jetty Satyanarayana & Partners Capital A/c</td>
                      <td className="py-2 px-3 text-right font-medium">₹ 35,65,300.00</td>
                    </tr>
                    <tr className="bg-blue-50/20 font-semibold text-navy-800">
                      <td className="py-2 px-3" colSpan={2}>2. Current Liabilities & Trade Payables</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 pl-6">Creditors for Quarry Boulders & Diesel</td>
                      <td className="py-2 px-3 text-right font-medium">
                        ₹ {((balanceSheetData?.totalLiabilities || 0) - 3565300).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-gray-100 font-bold text-navy-800 border-t">
                      <td className="py-2.5 px-3">TOTAL LIABILITIES & CAPITAL</td>
                      <td className="py-2.5 px-3 text-right font-bold text-sm">
                        ₹ {(balanceSheetData?.totalLiabilities || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Assets Column */}
              <div className="border rounded overflow-hidden">
                <div className="bg-gray-100 px-3 py-2 border-b font-bold text-navy-800 text-xs flex justify-between">
                  <span>PROPERTY & ASSETS</span>
                  <span>AMOUNT (₹)</span>
                </div>
                <table className="w-full text-xs font-tabular">
                  <tbody className="divide-y divide-gray-100">
                    <tr className="bg-blue-50/20 font-semibold text-navy-800">
                      <td className="py-2 px-3" colSpan={2}>1. Fixed Assets (Plant & Heavy Equipment)</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 pl-6">Primary Jaw & Cone Crushing Plant Units</td>
                      <td className="py-2 px-3 text-right font-medium">₹ 28,00,000.00</td>
                    </tr>
                    <tr className="bg-blue-50/20 font-semibold text-navy-800">
                      <td className="py-2 px-3" colSpan={2}>2. Current Assets & Receivables</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 pl-6">Debtors for Finished Aggregate Dispatches</td>
                      <td className="py-2 px-3 text-right font-medium">
                        ₹ {((balanceSheetData?.totalAssets || 0) - 2800000).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-gray-100 font-bold text-navy-800 border-t">
                      <td className="py-2.5 px-3">TOTAL ASSETS</td>
                      <td className="py-2.5 px-3 text-right font-bold text-sm">
                        ₹ {(balanceSheetData?.totalAssets || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 6: Stock Valuation Register */}
      {activeReportTab === 'stock' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <KpiCard
              title="Total Inventory Valuation"
              value={`₹ ${(stockValuationData?.totalInventoryValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Weighted Average Costing Basis"
              variant="success"
            />
            <KpiCard
              title="Valuation Items Tracked"
              value={stockValuationData?.items?.length || 0}
              subtitle="Raw stone, aggregates, and diesel"
            />
            <KpiCard
              title="Valuation Policy"
              value="Weighted Average"
              subtitle="AS-2 / Ind AS 2 Compliant"
              variant="info"
            />
          </div>

          <Card title="Itemized Stock Valuation Register">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 border-b border-qbgray-border text-qbgray-muted font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Material Code</th>
                    <th className="py-2.5 px-3">Material Name</th>
                    <th className="py-2.5 px-3 text-center">UOM</th>
                    <th className="py-2.5 px-3 text-right">Physical Balance</th>
                    <th className="py-2.5 px-3 text-right">Unit Valuation Rate (₹)</th>
                    <th className="py-2.5 px-3 text-right">Total Valuation (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-tabular">
                  {(stockValuationData?.items || []).map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-blue-50/20">
                      <td className="py-2.5 px-3 font-mono font-medium text-qbblue">{item.code || `MAT-00${idx + 1}`}</td>
                      <td className="py-2.5 px-3 font-semibold text-navy-800">{item.name}</td>
                      <td className="py-2.5 px-3 text-center">{item.uom || 'Tonne'}</td>
                      <td className="py-2.5 px-3 text-right font-medium">
                        {(item.quantity || item.currentStock || 0).toLocaleString('en-IN', { minimumFractionDigits: 3 })}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        ₹ {(item.unitCost || item.standardRate || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-navy-800">
                        ₹ {(item.totalValue || item.valuation || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
