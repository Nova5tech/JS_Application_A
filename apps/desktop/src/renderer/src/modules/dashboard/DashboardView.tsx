import React, { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Boxes,
  Factory,
  Wallet,
  AlertCircle,
  Truck,
  RefreshCw,
  Plus,
  Scale,
  Fuel,
  ArrowUpRight
} from 'lucide-react';
import {
  Card,
  Button,
  KpiCard,
  PageHeader,
  AttentionPanel,
  AttentionAlertItem
} from '../../components/ui';
import {
  ProductionTargetBarChart,
  CrushingVsDispatchBarChart,
  AgeingDistributionBar,
  TargetBarPoint,
  BarDataPoint,
  AgeingSegment
} from '../../components/ui/ChartPanel';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';

interface DashboardStats {
  todaySales: number;
  todayCollections: number;
  crushingProductionTodayMt: number;
  dispatchTodayMt: number;
  overdueReceivables: number;
  totalReceivables: number;
  cashBankBalance: number;
  finishedStockMt: number;
  dieselBalanceLitres: number;
}

interface StockOverview {
  materialName: string;
  category: string;
  quantityMt: number;
  reorderLevel: number;
  status: 'OPTIMAL' | 'LOW' | 'CRITICAL';
}

interface DashboardViewProps {
  onNavigateTab: (tabId: string) => void;
}

const formatDisplayWorkingDate = (isoDate: string): string => {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab }) => {
  const { company, activeFY, workingDate } = useCompany();

  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 284500,
    todayCollections: 180000,
    crushingProductionTodayMt: 320.5,
    dispatchTodayMt: 295.2,
    overdueReceivables: 642000,
    totalReceivables: 1845000,
    cashBankBalance: 1250400,
    finishedStockMt: 8450.0,
    dieselBalanceLitres: 4850.0
  });

  const [chartMode, setChartMode] = useState<'production' | 'sales'>('production');

  const [productionTrend] = useState<TargetBarPoint[]>([
    { label: '08 May', value: 275, unit: 'MT' },
    { label: '09 May', value: 308, unit: 'MT' },
    { label: '10 May', value: 292, unit: 'MT' },
    { label: '11 May', value: 254, unit: 'MT' },
    { label: '12 May', value: 335, unit: 'MT' },
    { label: '13 May', value: 312, unit: 'MT' },
    { label: 'Today', value: 320.5, unit: 'MT' }
  ]);

  const [salesTrend] = useState<TargetBarPoint[]>([
    { label: '08 May', value: 185, unit: '₹k' },
    { label: '09 May', value: 240, unit: '₹k' },
    { label: '10 May', value: 310, unit: '₹k' },
    { label: '11 May', value: 195, unit: '₹k' },
    { label: '12 May', value: 275, unit: '₹k' },
    { label: '13 May', value: 220, unit: '₹k' },
    { label: 'Today', value: 284.5, unit: '₹k' }
  ]);

  const [crushingVsDispatch] = useState<BarDataPoint[]>([
    { grade: '20mm Graded Aggregate', productionMt: 145.0, dispatchMt: 130.0 },
    { grade: 'M-Sand (Zone II Crushed)', productionMt: 95.0, dispatchMt: 88.0 },
    { grade: '10mm Graded Chips', productionMt: 52.5, dispatchMt: 48.0 },
    { grade: '40mm Railway Ballast', productionMt: 28.0, dispatchMt: 29.2 }
  ]);

  const [ageingSegments] = useState<AgeingSegment[]>([
    { label: '0–30 Days', amount: 840000, color: '#16B981' },
    { label: '31–60 Days', amount: 363000, color: '#3B82F6' },
    { label: '61–90 Days', amount: 320000, color: '#F59E0B' },
    { label: '90+ Days', amount: 322000, color: '#DC2626' }
  ]);

  const [stockOverview, setStockOverview] = useState<StockOverview[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [ageingRes, stocksRes] = await Promise.allSettled([
        apiClient.get<{ summary: { totalOutstanding: number; overdueTotal?: number } }>('sales/ageing'),
        apiClient.get<Array<{ materialName: string; currentStock: number; uom: string; reorderLevel: number }>>('inventory/stocks')
      ]);

      if (ageingRes.status === 'fulfilled' && ageingRes.value?.summary) {
        setStats((prev) => ({
          ...prev,
          totalReceivables: ageingRes.value.summary.totalOutstanding || prev.totalReceivables,
          overdueReceivables: ageingRes.value.summary.overdueTotal || prev.overdueReceivables
        }));
      }

      if (stocksRes.status === 'fulfilled' && Array.isArray(stocksRes.value)) {
        const stocks = stocksRes.value;
        const totalMt = stocks
          .filter((s) => s.uom === 'Tonne' && !s.materialName.includes('Raw Stone'))
          .reduce((sum, s) => sum + (Number(s.currentStock) || 0), 0);

        const diesel =
          stocks.find((s) => s.materialName.toLowerCase().includes('diesel'))?.currentStock || 4850;

        setStats((prev) => ({
          ...prev,
          finishedStockMt: totalMt > 0 ? totalMt : prev.finishedStockMt,
          dieselBalanceLitres: diesel
        }));

        setStockOverview(
          stocks.slice(0, 4).map((s) => ({
            materialName: s.materialName,
            category: s.materialName.includes('ROM')
              ? 'Raw Material'
              : s.materialName.includes('Diesel')
              ? 'Fuel'
              : 'Finished Goods',
            quantityMt: Number(s.currentStock) || 0,
            reorderLevel: s.reorderLevel || 200,
            status: Number(s.currentStock) < (s.reorderLevel || 200) ? 'LOW' : 'OPTIMAL'
          }))
        );
      } else {
        setStockOverview([
          { materialName: '20mm Graded Aggregate', category: 'Finished Goods', quantityMt: 3420.0, reorderLevel: 300, status: 'OPTIMAL' },
          { materialName: 'M-Sand (Zone II Crushed)', category: 'Finished Goods', quantityMt: 2150.0, reorderLevel: 250, status: 'OPTIMAL' },
          { materialName: '10mm Graded Chips', category: 'Finished Goods', quantityMt: 1280.0, reorderLevel: 200, status: 'OPTIMAL' },
          { materialName: 'Raw Stone Boulders (ROM)', category: 'Raw Material', quantityMt: 4850.5, reorderLevel: 500, status: 'OPTIMAL' }
        ]);
      }
    } catch {
      // Keep fallback state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const attentionItems: AttentionAlertItem[] = [
    {
      id: 'att-overdue',
      title: 'Overdue customer receivables past 60/90 days credit limit',
      subtitle: 'Sales & Ageing • Verify party credit limits before issuing dispatch challans',
      amountOrValue: `₹${stats.overdueReceivables.toLocaleString('en-IN')}`,
      dueLabel: 'overdue',
      severity: 'late',
      onClick: () => onNavigateTab('outstanding')
    },
    {
      id: 'att-collections',
      title: 'Today’s bank & cash collection realizations pending reconciliation',
      subtitle: 'Accounts & BRS • Match RTGS/NEFT receipts against open GST invoices',
      amountOrValue: `₹${stats.todayCollections.toLocaleString('en-IN')}`,
      dueLabel: 'today',
      severity: 'today',
      onClick: () => onNavigateTab('accounts')
    },
    {
      id: 'att-weighbridge',
      title: 'Outward tipper weighments & IoT gate clearance active',
      subtitle: 'Vehicle & Gate • 14 outward challans recorded for current shift',
      amountOrValue: `${stats.dispatchTodayMt.toFixed(1)} MT`,
      dueLabel: 'upcoming',
      severity: 'upcoming',
      onClick: () => onNavigateTab('vehicles')
    }
  ];

  const summaryRows = [
    { label: 'Crushing output (today)', value: `${stats.crushingProductionTodayMt.toFixed(1)} MT`, onClick: () => onNavigateTab('production') },
    { label: 'Outward dispatch', value: `${stats.dispatchTodayMt.toFixed(1)} MT`, onClick: () => onNavigateTab('vehicles') },
    { label: 'Today’s sales billed', value: `₹${stats.todaySales.toLocaleString('en-IN')}`, onClick: () => onNavigateTab('sales') },
    { label: 'Collections realized', value: `₹${stats.todayCollections.toLocaleString('en-IN')}`, onClick: () => onNavigateTab('accounts') },
    { label: 'Overdue receivables', value: `₹${stats.overdueReceivables.toLocaleString('en-IN')}`, onClick: () => onNavigateTab('outstanding') }
  ];

  return (
    <div className="space-y-4">
      {/* SECTION A — Page Heading */}
      <PageHeader
        breadcrumbs={[
          { label: company?.tradeName || 'QuarryBooks' },
          { label: 'Today' },
          { label: 'My Dashboard' }
        ]}
        title="My Dashboard"
        subtitle={`${company?.name || 'Jetty Satyanarayana & Others'} • ${formatDisplayWorkingDate(workingDate)} • FY ${activeFY?.code || '2026-27'}`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
              onClick={fetchDashboardData}
              className="bg-white border-erp-border text-erp-text hover:bg-erp-bg"
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => onNavigateTab('sales')}
              className="bg-primary hover:bg-primary-hover text-white font-semibold"
            >
              New GST Invoice
            </Button>
          </>
        }
      />

      {/* SECTION B — Needs Attention Panel */}
      <AttentionPanel
        title="Needs attention"
        lateCount={1}
        todayCount={1}
        upcomingCount={1}
        totalCount={3}
        items={attentionItems}
        onViewAll={() => onNavigateTab('outstanding')}
      />

      {/* SECTION C — Compact KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          title="Billed today"
          value={`₹${stats.todaySales.toLocaleString('en-IN')}`}
          subtitle="Net GST invoiced"
          trend="+12.4%"
          isPositiveTrend={true}
          variant="purple"
          icon={<Receipt className="w-5 h-5" />}
          onClick={() => onNavigateTab('sales')}
        />
        <KpiCard
          title="Made today"
          value={`${stats.crushingProductionTodayMt.toFixed(1)} MT`}
          subtitle="93.8% crushing yield"
          variant="warning"
          icon={<Factory className="w-5 h-5" />}
          onClick={() => onNavigateTab('production')}
        />
        <KpiCard
          title="Dispatched today"
          value={`${stats.dispatchTodayMt.toFixed(1)} MT`}
          subtitle="14 tipper challans"
          variant="blue"
          icon={<Scale className="w-5 h-5" />}
          onClick={() => onNavigateTab('vehicles')}
        />
        <KpiCard
          title="Finished stock"
          value={`${stats.finishedStockMt.toLocaleString('en-IN')} MT`}
          subtitle="Ready aggregate yard"
          variant="success"
          icon={<Boxes className="w-5 h-5" />}
          onClick={() => onNavigateTab('inventory')}
        />
      </div>

      {/* Secondary Financial & Resource KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          title="Collections today"
          value={`₹${stats.todayCollections.toLocaleString('en-IN')}`}
          subtitle="Bank & cash inflows"
          variant="success"
          icon={<Wallet className="w-5 h-5" />}
          onClick={() => onNavigateTab('accounts')}
        />
        <KpiCard
          title="Cash & bank balance"
          value={`₹${stats.cashBankBalance.toLocaleString('en-IN')}`}
          subtitle="Liquid operating funds"
          variant="blue"
          icon={<Truck className="w-5 h-5" />}
          onClick={() => onNavigateTab('accounts')}
        />
        <KpiCard
          title="Total receivables"
          value={`₹${stats.totalReceivables.toLocaleString('en-IN')}`}
          subtitle={`₹${stats.overdueReceivables.toLocaleString('en-IN')} overdue`}
          variant="danger"
          icon={<AlertCircle className="w-5 h-5" />}
          onClick={() => onNavigateTab('outstanding')}
        />
        <KpiCard
          title="Diesel (HSD) stock"
          value={`${stats.dieselBalanceLitres.toLocaleString('en-IN')} L`}
          subtitle="Crusher & tipper fuel"
          variant="default"
          icon={<Fuel className="w-5 h-5" />}
          onClick={() => onNavigateTab('inventory')}
        />
      </div>

      {/* SECTION D — Two-Column Charts & Operational Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Card
            headerVariant="section"
            title={chartMode === 'production' ? 'PRODUCTION' : 'DAILY SALES'}
            actions={
              <div className="flex items-center gap-2">
                <span className="text-xs text-erp-secondary hidden sm:inline">
                  {chartMode === 'production' ? 'MT a day • target 300' : '₹k a day • target 250k'}
                </span>
                <div className="inline-flex rounded-md border border-erp-border bg-white p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setChartMode('production')}
                    className={`px-2 py-0.5 rounded font-medium transition ${
                      chartMode === 'production'
                        ? 'bg-[#EAF3FF] text-primary'
                        : 'text-erp-secondary hover:text-erp-text'
                    }`}
                  >
                    Output
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('sales')}
                    className={`px-2 py-0.5 rounded font-medium transition ${
                      chartMode === 'sales'
                        ? 'bg-[#EAF3FF] text-primary'
                        : 'text-erp-secondary hover:text-erp-text'
                    }`}
                  >
                    Sales
                  </button>
                </div>
              </div>
            }
          >
            <ProductionTargetBarChart
              data={chartMode === 'production' ? productionTrend : salesTrend}
              target={chartMode === 'production' ? 300 : 250}
              unitLabel={chartMode === 'production' ? 'MT' : '₹k'}
              height={195}
            />
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card
            headerVariant="section"
            title="WEIGHBRIDGE & OPERATIONS"
            subtitle="today"
            className="h-full"
          >
            <div className="divide-y divide-erp-border">
              {summaryRows.map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#F8FAFC] px-1 rounded transition group"
                >
                  <span className="text-[13px] text-erp-secondary group-hover:text-erp-text flex items-center gap-1">
                    {row.label}
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition" />
                  </span>
                  <span className="text-[13px] font-bold text-erp-text font-tabular">
                    {row.value}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* SECTION E — Grade Output vs Dispatch & Ageing/Stock Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6">
          <Card
            headerVariant="section"
            title="OUTPUT VS DISPATCH BY GRADE"
            subtitle="Daily MT balance"
          >
            <CrushingVsDispatchBarChart data={crushingVsDispatch} />
          </Card>
        </div>

        <div className="lg:col-span-6">
          <Card
            headerVariant="section"
            title="RECEIVABLES AGEING & STOCK HEALTH"
            actions={
              <button
                type="button"
                onClick={() => onNavigateTab('inventory')}
                className="text-xs font-medium text-primary hover:underline"
              >
                View Yard Stock →
              </button>
            }
          >
            <div className="space-y-4">
              <AgeingDistributionBar segments={ageingSegments} />

              <div className="pt-3 border-t border-erp-border divide-y divide-erp-border">
                {stockOverview.map((s) => (
                  <div key={s.materialName} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-erp-text">{s.materialName}</span>
                      <span className="text-erp-muted ml-2">({s.category})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-erp-text font-tabular">
                        {s.quantityMt.toLocaleString('en-IN')} MT
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          s.status === 'OPTIMAL'
                            ? 'bg-[#ECFDF5] text-[#16B981]'
                            : 'bg-[#FEF3C7] text-[#D97706]'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
