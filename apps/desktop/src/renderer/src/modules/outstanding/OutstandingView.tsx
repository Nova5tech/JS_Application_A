import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertCircle,
  TrendingDown,
  Users,
  Building2,
  RefreshCw,
  Search,
  Calendar,
  FileText,
  Download,
  Printer,
  ShieldAlert
} from 'lucide-react';
import {
  Card,
  Button,
  Badge,
  DataTable,
  Tabs,
  KpiCard,
  Modal,
  PageHeader,
  Column
} from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';
import {
  DebtorAgeingItemDto,
  CreditorAgeingItemDto,
  DueThisWeekItemDto,
  SalesInvoiceDto,
  PurchaseBillDto
} from '@quarrybooks/shared';

const formatINR = (val: number | string): string => {
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '₹0.00';
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const OutstandingView: React.FC = () => {
  const { company } = useCompany();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';

  const [activeTab, setActiveTab] = useState<'debtors' | 'creditors' | 'planner'>('debtors');
  const [debtors, setDebtors] = useState<DebtorAgeingItemDto[]>([]);
  const [creditors, setCreditors] = useState<CreditorAgeingItemDto[]>([]);
  const [plannerItems, setPlannerItems] = useState<DueThisWeekItemDto[]>([]);
  const [plannerFilter, setPlannerFilter] = useState<'ALL' | 'OVERDUE' | 'DUE_TODAY' | 'THIS_WEEK'>('ALL');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Drill-down Modal
  const [selectedParty, setSelectedParty] = useState<{
    type: 'CUSTOMER' | 'SUPPLIER';
    id: string;
    name: string;
  } | null>(null);
  const [partyInvoices, setPartyInvoices] = useState<SalesInvoiceDto[]>([]);
  const [partyBills, setPartyBills] = useState<PurchaseBillDto[]>([]);
  const [loadingPartyDocs, setLoadingPartyDocs] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [debRes, credRes, planRes] = await Promise.allSettled([
        apiClient.get<DebtorAgeingItemDto[]>('sales/ageing', { companyId }),
        apiClient.get<CreditorAgeingItemDto[]>('purchases/ageing', { companyId }),
        apiClient.get<DueThisWeekItemDto[]>('purchases/due-this-week', { companyId })
      ]);

      if (debRes.status === 'fulfilled' && Array.isArray(debRes.value)) {
        setDebtors(debRes.value);
      }
      if (credRes.status === 'fulfilled' && Array.isArray(credRes.value)) {
        setCreditors(credRes.value);
      }
      if (planRes.status === 'fulfilled' && Array.isArray(planRes.value)) {
        setPlannerItems(planRes.value);
      }
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openPartyBills = async (type: 'CUSTOMER' | 'SUPPLIER', id: string, name: string) => {
    setSelectedParty({ type, id, name });
    setLoadingPartyDocs(true);
    try {
      if (type === 'CUSTOMER') {
        const list = await apiClient.get<SalesInvoiceDto[]>('sales/invoices', { companyId });
        setPartyInvoices((list || []).filter((inv) => inv.customerPartyId === id));
      } else {
        const list = await apiClient.get<PurchaseBillDto[]>('purchases/bills', { companyId });
        setPartyBills((list || []).filter((b) => b.supplierPartyId === id));
      }
    } catch {
      setPartyInvoices([]);
      setPartyBills([]);
    } finally {
      setLoadingPartyDocs(false);
    }
  };

  const exportPartyStatementCsv = () => {
    if (!selectedParty) return;
    const rows: string[] = [
      `QUARRYBOOKS — ${selectedParty.type} STATEMENT`,
      `Party: ${selectedParty.name}`,
      ''
    ];
    if (selectedParty.type === 'CUSTOMER') {
      rows.push('Invoice No,Date,Due Date,Grand Total,Paid,Balance,Status');
      partyInvoices.forEach((inv) => {
        rows.push(
          `${inv.invoiceNumber},${inv.invoiceDate},${inv.dueDate},${inv.grandTotal},${inv.paidAmount},${inv.balanceAmount},${inv.paymentStatus}`
        );
      });
    } else {
      rows.push('Bill No,Supplier Inv No,Date,Due Date,Grand Total,Paid,Balance,Status');
      partyBills.forEach((b) => {
        rows.push(
          `${b.billNumber},${b.supplierInvoiceNumber},${b.billDate},${b.dueDate},${b.grandTotal},${b.paidAmount},${b.balanceAmount},${b.paymentStatus}`
        );
      });
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedParty.name.replace(/\s+/g, '_')}_Statement.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Summary Totals
  const totalReceivable = useMemo(
    () => debtors.reduce((s, d) => s + (d.totalOutstanding || 0), 0),
    [debtors]
  );
  const totalDebtorOverdue = useMemo(
    () => debtors.reduce((s, d) => s + (d.bucket31To60 + d.bucket61To90 + d.bucket90Plus), 0),
    [debtors]
  );
  const totalPayable = useMemo(
    () => creditors.reduce((s, c) => s + (c.totalOutstanding || 0), 0),
    [creditors]
  );
  const overdueBillsDueCount = useMemo(
    () => plannerItems.filter((p) => p.daysRemaining < 0).length,
    [plannerItems]
  );

  const filteredDebtors = debtors.filter((d) =>
    d.customerName.toLowerCase().includes(search.toLowerCase())
  );
  const filteredCreditors = creditors.filter((c) =>
    c.supplierName.toLowerCase().includes(search.toLowerCase())
  );
  const filteredPlanner = plannerItems.filter((p) => {
    const matchesSearch =
      !search ||
      p.supplierName.toLowerCase().includes(search.toLowerCase()) ||
      p.billNumber.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (plannerFilter === 'OVERDUE') return p.daysRemaining < 0;
    if (plannerFilter === 'DUE_TODAY') return p.daysRemaining === 0;
    if (plannerFilter === 'THIS_WEEK') return p.daysRemaining >= 0 && p.daysRemaining <= 7;
    return true;
  });

  const debtorColumns: Column<DebtorAgeingItemDto>[] = [
    {
      header: 'Customer',
      render: (r) => (
        <div>
          <div className="font-semibold text-charcoal-900 text-xs">{r.customerName}</div>
          <div className="text-[11px] text-gray-500">
            Limit: {formatINR(r.creditLimit)} • {r.creditDays} days
            {r.isCreditLimitExceeded && (
              <span className="ml-1.5 text-red-600 font-semibold">(Limit Exceeded)</span>
            )}
          </div>
        </div>
      )
    },
    {
      header: 'Total Receivable',
      align: 'right',
      render: (r) => <span className="font-mono font-bold text-charcoal-900 text-xs">{formatINR(r.totalOutstanding)}</span>
    },
    {
      header: 'Available Credit',
      align: 'right',
      render: (r) => {
        const avail = Math.max(0, (r.creditLimit || 0) - r.totalOutstanding);
        return <span className="font-mono text-xs text-gray-600">{formatINR(avail)}</span>;
      }
    },
    { header: '0–30 Days', align: 'right', render: (r) => <span className="font-mono text-xs">{formatINR(r.bucket0To30)}</span> },
    { header: '31–60 Days', align: 'right', render: (r) => <span className="font-mono text-xs text-amber-700">{formatINR(r.bucket31To60)}</span> },
    { header: '61–90 Days', align: 'right', render: (r) => <span className="font-mono text-xs text-orange-700">{formatINR(r.bucket61To90)}</span> },
    { header: '90+ Days', align: 'right', render: (r) => <span className="font-mono text-xs font-bold text-red-600">{formatINR(r.bucket90Plus)}</span> },
    {
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          icon={<FileText className="w-3.5 h-3.5" />}
          onClick={() => openPartyBills('CUSTOMER', r.customerPartyId, r.customerName)}
        >
          View Bills
        </Button>
      )
    }
  ];

  const creditorColumns: Column<CreditorAgeingItemDto>[] = [
    {
      header: 'Supplier',
      render: (r) => (
        <div>
          <div className="font-semibold text-charcoal-900 text-xs">{r.supplierName}</div>
          <div className="text-[11px] text-gray-500">
            Credit Terms: {r.creditDays} days • Overdue Bills: {r.overdueBillsCount}
          </div>
        </div>
      )
    },
    {
      header: 'Total Payable',
      align: 'right',
      render: (r) => <span className="font-mono font-bold text-charcoal-900 text-xs">{formatINR(r.totalOutstanding)}</span>
    },
    { header: '0–30 Days', align: 'right', render: (r) => <span className="font-mono text-xs">{formatINR(r.bucket0To30)}</span> },
    { header: '31–60 Days', align: 'right', render: (r) => <span className="font-mono text-xs text-amber-700">{formatINR(r.bucket31To60)}</span> },
    { header: '61–90 Days', align: 'right', render: (r) => <span className="font-mono text-xs text-orange-700">{formatINR(r.bucket61To90)}</span> },
    { header: '90+ Days', align: 'right', render: (r) => <span className="font-mono text-xs font-bold text-red-600">{formatINR(r.bucket90Plus)}</span> },
    {
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          icon={<FileText className="w-3.5 h-3.5" />}
          onClick={() => openPartyBills('SUPPLIER', r.supplierPartyId, r.supplierName)}
        >
          View Bills
        </Button>
      )
    }
  ];

  const plannerColumns: Column<DueThisWeekItemDto>[] = [
    { header: 'Bill No', render: (r) => <span className="font-mono font-semibold text-xs text-navy-900">{r.billNumber}</span> },
    { header: 'Supplier', render: (r) => <span className="text-xs font-medium">{r.supplierName}</span> },
    { header: 'Due Date', render: (r) => <span className="font-mono text-xs">{r.dueDate}</span> },
    { header: 'Balance Payable', align: 'right', render: (r) => <span className="font-mono font-bold text-xs">{formatINR(r.balanceAmount)}</span> },
    {
      header: 'Priority',
      render: (r) => (
        <Badge variant={r.daysRemaining < 0 ? 'danger' : r.daysRemaining === 0 ? 'warning' : 'info'}>
          {r.status}
        </Badge>
      )
    }
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader
        breadcrumbs={[{ label: 'QuarryBooks' }, { label: 'Debtors & Creditors' }]}
        title="Money to Receive & Money to Pay"
        subtitle="Track overdue customer receivables, supplier payables, ageing buckets (0–30, 31–60, 61–90, 90+ days), and weekly payment schedules."
        actions={
          <Button variant="outline" size="sm" icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />} onClick={fetchAll}>
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Money to Receive — Debtors"
          value={formatINR(totalReceivable)}
          subtitle={`${debtors.length} customer(s) with open balance`}
          icon={<Users className="w-5 h-5" />}
          iconBg="bg-blue-50 text-blue-600"
        />
        <KpiCard
          title="Overdue Customer Amount"
          value={formatINR(totalDebtorOverdue)}
          subtitle="Past 30+ days ageing"
          icon={<ShieldAlert className="w-5 h-5" />}
          iconBg="bg-red-50 text-red-600"
        />
        <KpiCard
          title="Money to Pay — Creditors"
          value={formatINR(totalPayable)}
          subtitle={`${creditors.length} supplier(s) with open balance`}
          icon={<Building2 className="w-5 h-5" />}
          iconBg="bg-amber-50 text-amber-600"
        />
        <KpiCard
          title="Supplier Bills Overdue"
          value={String(overdueBillsDueCount)}
          subtitle="Needs immediate payment planning"
          icon={<Calendar className="w-5 h-5" />}
          iconBg="bg-purple-50 text-purple-600"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Tabs
          tabs={[
            { id: 'debtors', label: 'Money to Receive (Debtors)' },
            { id: 'creditors', label: 'Money to Pay (Creditors)' },
            { id: 'planner', label: 'Payment Planner' }
          ]}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as 'debtors' | 'creditors' | 'planner')}
        />

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter by party or bill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-gray-300 rounded-md"
          />
        </div>
      </div>

      {activeTab === 'debtors' && (
        <Card className="p-0 overflow-hidden">
          <DataTable<DebtorAgeingItemDto>
            columns={debtorColumns}
            data={filteredDebtors}
            keyExtractor={(r) => r.customerPartyId}
            isLoading={loading}
            emptyMessage="No unpaid customer invoices found."
          />
        </Card>
      )}

      {activeTab === 'creditors' && (
        <Card className="p-0 overflow-hidden">
          <DataTable<CreditorAgeingItemDto>
            columns={creditorColumns}
            data={filteredCreditors}
            keyExtractor={(r) => r.supplierPartyId}
            isLoading={loading}
            emptyMessage="No unpaid supplier bills found."
          />
        </Card>
      )}

      {activeTab === 'planner' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'OVERDUE', 'DUE_TODAY', 'THIS_WEEK'] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={plannerFilter === f ? 'primary' : 'outline'}
                onClick={() => setPlannerFilter(f)}
              >
                {f === 'ALL'
                  ? 'All Upcoming & Overdue'
                  : f === 'OVERDUE'
                  ? 'Overdue'
                  : f === 'DUE_TODAY'
                  ? 'Due Today'
                  : 'Due This Week'}
              </Button>
            ))}
          </div>
          <Card className="p-0 overflow-hidden">
            <DataTable<DueThisWeekItemDto>
              columns={plannerColumns}
              data={filteredPlanner}
              keyExtractor={(r) => r.purchaseBillId}
              isLoading={loading}
              emptyMessage="No supplier bills due in this period."
            />
          </Card>
        </div>
      )}

      {/* Party Bills & Statement Drill-down Modal */}
      <Modal
        isOpen={Boolean(selectedParty)}
        onClose={() => setSelectedParty(null)}
        title={selectedParty ? `${selectedParty.name} — Bill-by-Bill Statement` : 'Statement'}
        maxWidth="2xl"
      >
        {selectedParty && (
          <div className="space-y-4">
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" icon={<Download className="w-3.5 h-3.5" />} onClick={exportPartyStatementCsv}>
                Export CSV
              </Button>
              <Button size="sm" variant="outline" icon={<Printer className="w-3.5 h-3.5" />} onClick={() => window.print()}>
                Print Statement
              </Button>
            </div>
            {loadingPartyDocs ? (
              <div className="py-8 text-center text-xs text-gray-500">Loading statement...</div>
            ) : selectedParty.type === 'CUSTOMER' ? (
              <table className="w-full text-xs border border-qbgray-border rounded">
                <thead className="bg-gray-50 border-b border-qbgray-border text-gray-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Invoice No</th>
                    <th className="px-3 py-2 text-left">Date</th>
                    <th className="px-3 py-2 text-left">Due Date</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Paid</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                    <th className="px-3 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-qbgray-border">
                  {partyInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-3 py-2 font-mono font-semibold">{inv.invoiceNumber}</td>
                      <td className="px-3 py-2 font-mono">{inv.invoiceDate}</td>
                      <td className="px-3 py-2 font-mono">{inv.dueDate}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatINR(inv.grandTotal)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatINR(inv.paidAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-red-600">{formatINR(inv.balanceAmount)}</td>
                      <td className="px-3 py-2 text-center">
                        <Badge variant={inv.paymentStatus === 'PAID' ? 'success' : 'warning'}>{inv.paymentStatus}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs border border-qbgray-border rounded">
                <thead className="bg-gray-50 border-b border-qbgray-border text-gray-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Bill No</th>
                    <th className="px-3 py-2 text-left">Supplier Inv</th>
                    <th className="px-3 py-2 text-left">Due Date</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Paid</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                    <th className="px-3 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-qbgray-border">
                  {partyBills.map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-2 font-mono font-semibold">{b.billNumber}</td>
                      <td className="px-3 py-2 font-mono">{b.supplierInvoiceNumber}</td>
                      <td className="px-3 py-2 font-mono">{b.dueDate}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatINR(b.grandTotal)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatINR(b.paidAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-red-600">{formatINR(b.balanceAmount)}</td>
                      <td className="px-3 py-2 text-center">
                        <Badge variant={b.paymentStatus === 'PAID' ? 'success' : 'warning'}>{b.paymentStatus}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
export default OutstandingView;
