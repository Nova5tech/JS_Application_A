import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  ChevronDown,
  Plus,
  Receipt,
  ShoppingCart,
  ArrowRightLeft,
  ArrowRight
} from 'lucide-react';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';
import { useAuth } from '../../context/AuthContext';
import { RoleName, VoucherDto, VoucherType } from '@quarrybooks/shared';

interface DashboardStats {
  todaySales: number;
  todayCollections: number;
  todayPayments: number;
  cashInHand: number;
  totalBankBalance: number;
  bankBalances: Array<{ ledgerId: string; bankName: string; accountName: string; balance: number }>;
  crushingProductionTodayMt: number;
  overdueReceivables: number;
  totalReceivables: number;
  totalPayables: number;
  overduePayables: number;
  finishedStockMt: number;
}

interface AttentionItem {
  id: string;
  partyName: string;
  typeLabel: string;
  amount: number;
  badgeText: string;
  severity: 'overdue' | 'today' | 'upcoming' | 'completed';
  targetTab: string;
}

interface CashFlowDay {
  isoDate: string;
  label: string;
  received: number;
  paid: number;
}

interface DashboardViewProps {
  onNavigateTab: (tabId: string) => void;
}

const formatINR = (val: number): string =>
  `₹${Math.round(val).toLocaleString('en-IN')}`;

const formatAxisTick = (val: number, useLakhs: boolean): string => {
  if (val === 0) return '0';
  if (useLakhs) {
    return `${(val / 100000).toFixed(1)} L`;
  }
  return `₹${Math.round(val / 1000)}k`;
};

const formatHeadingDate = (isoDate: string): string => {
  const parts = isoDate.split('-').map(Number);
  const dateObj =
    parts.length === 3 && !parts.some(isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

const buildLast7Days = (endIso: string): CashFlowDay[] => {
  const parts = endIso.split('-').map(Number);
  const base =
    parts.length === 3 && !parts.some(isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();

  const days: CashFlowDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    days.push({ isoDate: iso, label, received: 0, paid: 0 });
  }
  return days;
};

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab }) => {
  const { company, workingDate } = useCompany();
  const { user, hasPermission, hasRole } = useAuth();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';

  const canViewFinance =
    hasRole(RoleName.SUPER_ADMIN) ||
    hasRole(RoleName.ACCOUNTANT) ||
    hasRole(RoleName.AUDITOR) ||
    hasPermission('accounts:view');

  const canViewSales =
    hasRole(RoleName.SUPER_ADMIN) ||
    hasPermission('sales:view');

  const canViewOutstanding =
    hasRole(RoleName.SUPER_ADMIN) ||
    hasPermission('outstanding:view');

  const canViewOperations =
    hasRole(RoleName.SUPER_ADMIN) ||
    hasPermission('production:view') ||
    hasPermission('inventory:view');

  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    todayCollections: 0,
    todayPayments: 0,
    cashInHand: 0,
    totalBankBalance: 0,
    bankBalances: [],
    crushingProductionTodayMt: 0,
    overdueReceivables: 0,
    totalReceivables: 0,
    totalPayables: 0,
    overduePayables: 0,
    finishedStockMt: 0
  });

  const [attentionItems, setAttentionItems] = useState<AttentionItem[]>([]);
  const [cashFlowDays, setCashFlowDays] = useState<CashFlowDay[]>(() => buildLast7Days(workingDate));
  const [hoveredDay, setHoveredDay] = useState<CashFlowDay | null>(null);
  const [newEntryOpen, setNewEntryOpen] = useState(false);
  const [showBankBreakdown, setShowBankBreakdown] = useState(false);
  const newEntryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (newEntryRef.current && !newEntryRef.current.contains(e.target as Node)) {
        setNewEntryOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const fetchDashboardData = useCallback(async () => {
    const base7 = buildLast7Days(workingDate);
    try {
      const [summaryRes, vouchersRes] = await Promise.allSettled([
        apiClient.get<any>('reports/dashboard-summary', { companyId, date: workingDate }),
        canViewFinance
          ? apiClient.get<VoucherDto[]>('accounting/vouchers', {
              companyId,
              startDate: base7[0].isoDate,
              endDate: base7[6].isoDate
            })
          : Promise.resolve([])
      ]);

      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        const s = summaryRes.value;
        setStats({
          todaySales: Number(s.todaySales) || 0,
          todayCollections: Number(s.todayCollections) || 0,
          todayPayments: Number(s.todayPayments) || 0,
          cashInHand: Number(s.cashInHand) || 0,
          totalBankBalance: Number(s.totalBankBalance) || 0,
          bankBalances: Array.isArray(s.bankBalances) ? s.bankBalances : [],
          crushingProductionTodayMt: Number(s.todayProductionMt) || 0,
          overdueReceivables: Number(s.overdueReceivables) || 0,
          totalReceivables: Number(s.totalReceivables) || 0,
          totalPayables: Number(s.totalPayables) || 0,
          overduePayables: Number(s.overduePayables) || 0,
          finishedStockMt: Number(s.finishedStockMt) || 0
        });

        if (Array.isArray(s.needsAttention)) {
          setAttentionItems(
            s.needsAttention.map((item: any) => {
              const isPayable =
                item.direction === 'PAYABLE' ||
                String(item.message || '').toLowerCase().includes('pay') ||
                String(item.type || '').includes('PAY');
              return {
                id: item.id,
                partyName: item.partyName,
                typeLabel: isPayable ? 'To pay' : 'To receive',
                amount: Number(item.amount) || 0,
                badgeText:
                  item.overdueDays > 0
                    ? `${item.overdueDays} days overdue`
                    : item.type === 'DUE_TODAY'
                    ? 'Due today'
                    : item.type === 'COMPLETED'
                    ? 'Completed'
                    : 'Upcoming',
                severity:
                  item.overdueDays > 0 || item.type === 'CREDIT_LIMIT' || item.type === 'BOUNCED'
                    ? 'overdue'
                    : item.type === 'DUE_TODAY'
                    ? 'today'
                    : item.type === 'COMPLETED'
                    ? 'completed'
                    : 'upcoming',
                targetTab: item.targetTab || 'outstanding'
              };
            })
          );
        }
      }

      if (vouchersRes.status === 'fulfilled' && Array.isArray(vouchersRes.value)) {
        const dayMap = new Map(base7.map((d) => [d.isoDate, { ...d }]));
        for (const v of vouchersRes.value) {
          const entry = dayMap.get(v.voucherDate);
          if (!entry) continue;
          const amt = parseFloat(v.totalAmount) || 0;
          if (v.voucherType === VoucherType.RECEIPT) entry.received += amt;
          if (v.voucherType === VoucherType.PAYMENT) entry.paid += amt;
        }
        setCashFlowDays(Array.from(dayMap.values()));
      } else {
        setCashFlowDays(base7);
      }
    } catch {
      setCashFlowDays(base7);
    }
  }, [companyId, workingDate, canViewFinance]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Authorized "+ New entry" dropdown items
  const newEntryActions = useMemo(() => {
    const items = [
      { label: 'Create Sales Invoice', tab: 'sales', perm: 'sales:add', icon: Receipt },
      { label: 'Add Purchase Bill', tab: 'purchases', perm: 'purchases:add', icon: ShoppingCart },
      { label: 'Record Expense', tab: 'expenses', perm: 'accounts:add', icon: Banknote },
      { label: 'Record Money Received', tab: 'accounts:receipt', perm: 'accounts:add', icon: ArrowDownToLine },
      { label: 'Record Money Paid', tab: 'accounts:payment', perm: 'accounts:add', icon: ArrowUpFromLine },
      { label: 'Transfer Money', tab: 'accounts', perm: 'accounts:add', icon: ArrowRightLeft }
    ];
    return items.filter(
      (i) =>
        hasRole(RoleName.SUPER_ADMIN) ||
        user?.permissions?.includes('*') ||
        hasPermission(i.perm)
    );
  }, [hasPermission, hasRole, user?.permissions]);

  // Authorized summary strip items (avoid empty spaces for restricted roles)
  const summaryMetrics = useMemo(() => {
    const items: Array<{ label: string; value: number; tab: string }> = [];
    if (canViewSales) {
      items.push({ label: 'Sales today', value: stats.todaySales, tab: 'sales' });
    }
    if (canViewFinance) {
      items.push({ label: 'Money received', value: stats.todayCollections, tab: 'accounts:receipt' });
      items.push({ label: 'Money paid', value: stats.todayPayments, tab: 'accounts:payment' });
      items.push({ label: 'Cash in hand', value: stats.cashInHand, tab: 'accounts' });
    }
    return items;
  }, [canViewSales, canViewFinance, stats]);

  // Cash flow Y-axis scale
  const maxCashFlow = useMemo(() => {
    const rawMax = Math.max(100000, ...cashFlowDays.map((d) => Math.max(d.received, d.paid)));
    return Math.ceil(rawMax / 200000) * 200000;
  }, [cashFlowDays]);

  const useLakhs = maxCashFlow >= 200000;
  const yTicks = [maxCashFlow, maxCashFlow * 0.75, maxCashFlow * 0.5, maxCashFlow * 0.25, 0];

  const hasBalancesCard = canViewFinance || canViewOutstanding;

  return (
    <div className="space-y-4">
      {/* SECTION A — Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold text-[#101828] tracking-tight leading-tight">
            Business overview
          </h1>
          <p className="text-[14px] text-[#526071] mt-0.5">
            {formatHeadingDate(workingDate)}
          </p>
        </div>

        {newEntryActions.length > 0 && (
          <div ref={newEntryRef} className="relative">
            <button
              type="button"
              onClick={() => setNewEntryOpen((o) => !o)}
              className="h-[42px] px-4 bg-[#087A40] hover:bg-[#066536] text-white font-display text-[15px] font-semibold rounded-[8px] flex items-center gap-2 transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>New entry</span>
              <ChevronDown className="w-4 h-4 opacity-90" />
            </button>

            {newEntryOpen && (
              <div className="absolute right-0 mt-1.5 w-56 bg-white border border-[#DDE3E8] rounded-[10px] shadow-lg py-1.5 z-40">
                {newEntryActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.label}
                      type="button"
                      onClick={() => {
                        setNewEntryOpen(false);
                        onNavigateTab(act.tab);
                      }}
                      className="w-full px-3.5 py-2 text-left text-[14px] text-[#101828] hover:bg-[#E8F7EE] hover:text-[#064E2B] flex items-center gap-2.5 transition font-medium"
                    >
                      <Icon className="w-4 h-4 text-[#087A40]" />
                      <span>{act.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION B — Financial Summary Strip */}
      {summaryMetrics.length > 0 && (
        <div
          className={`bg-white rounded-[12px] border border-[#DDE3E8] shadow-[0_1px_2px_rgba(16,24,40,0.04)] grid grid-cols-1 sm:grid-cols-2 ${
            summaryMetrics.length >= 4
              ? 'lg:grid-cols-4'
              : summaryMetrics.length === 3
              ? 'lg:grid-cols-3'
              : summaryMetrics.length === 2
              ? 'lg:grid-cols-2'
              : ''
          } divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]`}
        >
          {summaryMetrics.map((metric) => (
            <button
              key={metric.label}
              type="button"
              onClick={() => onNavigateTab(metric.tab)}
              className="px-5 py-4 text-left hover:bg-[#F8FAFC] transition first:rounded-l-[12px] last:rounded-r-[12px]"
            >
              <p className="text-[14px] font-medium text-[#526071]">{metric.label}</p>
              <p className="font-financial text-[24px] font-bold text-[#101828] leading-tight mt-1">
                {formatINR(metric.value)}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* SECTION C — Needs Attention Table Panel */}
      {canViewOutstanding && (
        <div className="bg-white rounded-[12px] border border-[#DDE3E8] shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="font-display text-[19px] font-semibold text-[#101828]">
              Needs attention
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('outstanding')}
              className="text-[14px] font-semibold text-[#087A40] hover:text-[#066536] flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#526071]">
                  <th className="px-5 py-2.5 text-[14px] font-semibold">Party</th>
                  <th className="px-5 py-2.5 text-[14px] font-semibold">Type</th>
                  <th className="px-5 py-2.5 text-[14px] font-semibold text-right">Amount</th>
                  <th className="px-5 py-2.5 text-[14px] font-semibold text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {attentionItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-4 text-[14px] text-[#526071]">
                      No overdue customer invoices, supplier payments, or alerts right now.
                    </td>
                  </tr>
                ) : (
                  attentionItems.slice(0, 5).map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onNavigateTab(item.targetTab)}
                      className="hover:bg-[#F8FAFC] cursor-pointer transition"
                    >
                      <td className="px-5 py-3 text-[15px] font-medium text-[#101828]">
                        {item.partyName}
                      </td>
                      <td className="px-5 py-3 text-[14.5px] text-[#526071]">
                        {item.typeLabel}
                      </td>
                      <td className="px-5 py-3 text-[15px] font-semibold text-[#101828] text-right font-tabular">
                        {formatINR(item.amount)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-[12.5px] font-semibold ${
                            item.severity === 'overdue'
                              ? 'bg-[#FEE2E2] text-[#DC2626]'
                              : item.severity === 'today'
                              ? 'bg-[#FEF3C7] text-[#D97706]'
                              : item.severity === 'completed'
                              ? 'bg-[#E8F7EE] text-[#16A34A]'
                              : 'bg-[#FEF9E7] text-[#B7791F]'
                          }`}
                        >
                          {item.badgeText}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION D & E — Cash Flow (58%) & Balances (42%) */}
      {(canViewFinance || hasBalancesCard) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {canViewFinance && (
            <div
              className={`${
                hasBalancesCard ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-white rounded-[12px] border border-[#DDE3E8] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-[19px] font-semibold text-[#101828]">
                  Cash flow
                </h3>
                <div className="flex items-center gap-4 text-[13.5px] text-[#526071]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-[#138447] inline-block" />
                    Received
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-[#D9A62E] inline-block" />
                    Paid
                  </span>
                </div>
              </div>

              <div className="relative h-[200px] flex">
                {/* Y-axis */}
                <div className="w-16 pr-2.5 flex flex-col justify-between text-right text-[12px] text-[#667085] font-tabular pb-6">
                  {yTicks.map((t, idx) => (
                    <span key={idx}>{formatAxisTick(t, useLakhs)}</span>
                  ))}
                </div>

                {/* Bars + Grid */}
                <div className="flex-1 relative border-l border-b border-[#E5E7EB] flex items-end justify-around px-2">
                  {/* Subtle horizontal grid lines */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                    {[0, 1, 2, 3].map((line) => (
                      <div key={line} className="w-full border-t border-dashed border-[#E5E7EB]" />
                    ))}
                    <div />
                  </div>

                  {cashFlowDays.map((day) => {
                    const recPct = Math.min(100, (day.received / maxCashFlow) * 100);
                    const paidPct = Math.min(100, (day.paid / maxCashFlow) * 100);
                    return (
                      <div
                        key={day.isoDate}
                        onMouseEnter={() => setHoveredDay(day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        className="relative z-10 flex-1 h-full flex flex-col items-center justify-end cursor-pointer"
                      >
                        <div className="w-full h-[calc(100%-24px)] flex items-end justify-center gap-1.5 px-1">
                          <div
                            className="w-4 sm:w-5 bg-[#138447] rounded-t-[3px] transition-all"
                            style={{ height: `${Math.max(recPct, day.received > 0 ? 4 : 0)}%` }}
                          />
                          <div
                            className="w-4 sm:w-5 bg-[#D9A62E] rounded-t-[3px] transition-all"
                            style={{ height: `${Math.max(paidPct, day.paid > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                        <span className="h-6 flex items-center text-[12px] text-[#667085]">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}

                  {hoveredDay && (
                    <div className="absolute top-1 right-2 bg-[#101828] text-white text-[12px] px-3 py-1.5 rounded-[8px] shadow-md pointer-events-none z-20">
                      <div className="font-semibold">{hoveredDay.label}</div>
                      <div className="text-[#86EFAC]">Received: {formatINR(hoveredDay.received)}</div>
                      <div className="text-[#FDE68A]">Paid: {formatINR(hoveredDay.paid)}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {hasBalancesCard && (
            <div
              className={`${
                canViewFinance ? 'lg:col-span-5' : 'lg:col-span-12'
              } bg-white rounded-[12px] border border-[#DDE3E8] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-[19px] font-semibold text-[#101828]">
                  Balances
                </h3>
                {canViewFinance && stats.bankBalances.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowBankBreakdown((s) => !s)}
                    className="text-[13px] font-semibold text-[#087A40] hover:text-[#066536]"
                  >
                    {showBankBreakdown ? 'Hide banks' : 'Bank details'}
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#E5E7EB] flex-1 flex flex-col justify-center">
                {canViewFinance && (
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('accounts')}
                      className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] rounded-[8px] px-2 -mx-2 transition"
                    >
                      <span className="text-[15px] font-medium text-[#526071]">Bank balance</span>
                      <span className="font-financial text-[20px] font-bold text-[#101828]">
                        {formatINR(stats.totalBankBalance)}
                      </span>
                    </button>
                    {showBankBreakdown && stats.bankBalances.length > 0 && (
                      <div className="pb-2.5 pl-2 space-y-1">
                        {stats.bankBalances.map((b) => (
                          <div
                            key={b.ledgerId}
                            className="flex items-center justify-between text-[13px] text-[#526071]"
                          >
                            <span className="truncate">{b.bankName || b.accountName}</span>
                            <span className="font-tabular font-semibold text-[#101828]">
                              {formatINR(b.balance)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {canViewOutstanding && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('outstanding')}
                    className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] rounded-[8px] px-2 -mx-2 transition"
                  >
                    <span className="text-[15px] font-medium text-[#526071]">Money to receive</span>
                    <span className="font-financial text-[20px] font-bold text-[#101828]">
                      {formatINR(stats.totalReceivables)}
                    </span>
                  </button>
                )}

                {canViewOutstanding && canViewFinance && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('outstanding')}
                    className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] rounded-[8px] px-2 -mx-2 transition"
                  >
                    <span className="text-[15px] font-medium text-[#526071]">Money to pay</span>
                    <span className="font-financial text-[20px] font-bold text-[#101828]">
                      {formatINR(stats.totalPayables)}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION F — Operational Summary Strip */}
      {canViewOperations && (
        <div className="bg-white rounded-[12px] border border-[#DDE3E8] shadow-[0_1px_2px_rgba(16,24,40,0.04)] px-5 py-3.5 flex flex-wrap items-center gap-6 sm:gap-10">
          <button
            type="button"
            onClick={() => onNavigateTab('production')}
            className="flex items-center gap-3 text-left hover:opacity-80 transition"
          >
            <span className="text-[14.5px] font-medium text-[#526071]">Production today</span>
            <span className="font-financial text-[19px] font-bold text-[#101828]">
              {stats.crushingProductionTodayMt.toLocaleString('en-IN')} t
            </span>
          </button>

          <div className="hidden sm:block h-5 w-px bg-[#E5E7EB]" />

          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="flex items-center gap-3 text-left hover:opacity-80 transition"
          >
            <span className="text-[14.5px] font-medium text-[#526071]">Finished stock</span>
            <span className="font-financial text-[19px] font-bold text-[#101828]">
              {stats.finishedStockMt.toLocaleString('en-IN')} t
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default DashboardView;
