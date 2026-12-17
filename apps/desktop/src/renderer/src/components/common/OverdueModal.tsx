import React, { useState, useEffect, useMemo } from 'react';
import { AlertCircle, ArrowRight, Clock, Check } from 'lucide-react';
import { Modal, Button, Badge } from '../ui';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';
import { DebtorOverdueAlertDto, DueThisWeekItemDto } from '@quarrybooks/shared';

interface OverdueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSnooze?: (minutes: number) => void;
  onNavigateToOutstanding: () => void;
  overdueAmount: number;
}

const formatINR = (val: number): string =>
  `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const OverdueModal: React.FC<OverdueModalProps> = ({
  isOpen,
  onClose,
  onSnooze,
  onNavigateToOutstanding,
  overdueAmount
}) => {
  const { company } = useCompany();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';

  const [tab, setTab] = useState<'customers' | 'suppliers'>('customers');
  const [minAmount, setMinAmount] = useState<string>('0');
  const [minDays, setMinDays] = useState<string>('0');
  const [customerAlerts, setCustomerAlerts] = useState<DebtorOverdueAlertDto[]>([]);
  const [supplierDue, setSupplierDue] = useState<DueThisWeekItemDto[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    Promise.allSettled([
      apiClient.get<DebtorOverdueAlertDto[]>('sales/overdue-alerts', { companyId }),
      apiClient.get<DueThisWeekItemDto[]>('purchases/due-this-week', { companyId })
    ]).then(([cRes, sRes]) => {
      if (cRes.status === 'fulfilled' && Array.isArray(cRes.value)) {
        setCustomerAlerts(cRes.value);
      }
      if (sRes.status === 'fulfilled' && Array.isArray(sRes.value)) {
        setSupplierDue(sRes.value);
      }
    });
  }, [isOpen, companyId]);

  const minAmtNum = parseFloat(minAmount) || 0;
  const minDaysNum = parseInt(minDays, 10) || 0;

  const filteredCustomers = useMemo(
    () =>
      customerAlerts.filter(
        (c) => c.totalOverdue >= minAmtNum && c.oldestOverdueDays >= minDaysNum
      ),
    [customerAlerts, minAmtNum, minDaysNum]
  );

  const filteredSuppliers = useMemo(
    () =>
      supplierDue.filter((s) => {
        const overdueDays = s.daysRemaining < 0 ? Math.abs(s.daysRemaining) : 0;
        return s.balanceAmount >= minAmtNum && overdueDays >= minDaysNum;
      }),
    [supplierDue, minAmtNum, minDaysNum]
  );

  const displayTotal = useMemo(() => {
    if (customerAlerts.length > 0) {
      return customerAlerts.reduce((sum, c) => sum + c.totalOverdue, 0);
    }
    return overdueAmount;
  }, [customerAlerts, overdueAmount]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Overdue Receivables & Payables Alert" maxWidth="2xl">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <p className="font-bold">Action Required: Overdue Customer & Supplier Balances</p>
            <p className="mt-1 text-amber-800">
              Total overdue customer receivables:{' '}
              <strong className="font-mono font-bold text-red-700">{formatINR(displayTotal)}</strong>.
              Acknowledging this notice dismisses the pop-up only and does not mark any bill as paid.
            </p>
          </div>
        </div>

        {/* Separation Tabs + Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-qbgray-border pb-2">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={tab === 'customers' ? 'primary' : 'outline'}
              onClick={() => setTab('customers')}
            >
              Money to Receive ({filteredCustomers.length})
            </Button>
            <Button
              size="sm"
              variant={tab === 'suppliers' ? 'primary' : 'outline'}
              onClick={() => setTab('suppliers')}
            >
              Money to Pay ({filteredSuppliers.length})
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="text-gray-500">Min ₹:</label>
            <input
              type="number"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="w-24 px-2 py-1 border border-gray-300 rounded font-mono"
            />
            <label className="text-gray-500">Min Days:</label>
            <input
              type="number"
              value={minDays}
              onChange={(e) => setMinDays(e.target.value)}
              className="w-16 px-2 py-1 border border-gray-300 rounded font-mono"
            />
          </div>
        </div>

        {/* List */}
        <div className="max-h-60 overflow-y-auto border border-qbgray-border rounded-lg">
          {tab === 'customers' ? (
            filteredCustomers.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-500">No overdue customer alerts match the filter.</div>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-gray-50 border-b border-qbgray-border text-gray-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Customer</th>
                    <th className="px-3 py-2 text-center">Overdue Bills</th>
                    <th className="px-3 py-2 text-center">Oldest Overdue</th>
                    <th className="px-3 py-2 text-right">Overdue Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-qbgray-border">
                  {filteredCustomers.map((c) => (
                    <tr key={c.customerPartyId} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-semibold text-charcoal-900">{c.customerName}</td>
                      <td className="px-3 py-2 text-center font-mono">{c.unpaidInvoicesCount}</td>
                      <td className="px-3 py-2 text-center">
                        <Badge variant="danger">{c.oldestOverdueDays}+ days</Badge>
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-red-600">
                        {formatINR(c.totalOverdue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : filteredSuppliers.length === 0 ? (
            <div className="p-4 text-center text-xs text-gray-500">No supplier bills due or overdue match the filter.</div>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b border-qbgray-border text-gray-600">
                <tr>
                  <th className="px-3 py-2 text-left">Supplier / Bill</th>
                  <th className="px-3 py-2 text-left">Due Date</th>
                  <th className="px-3 py-2 text-center">Status</th>
                  <th className="px-3 py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-qbgray-border">
                {filteredSuppliers.map((s) => (
                  <tr key={s.purchaseBillId} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <div className="font-semibold text-charcoal-900">{s.supplierName}</div>
                      <div className="text-[11px] text-gray-500 font-mono">{s.billNumber}</div>
                    </td>
                    <td className="px-3 py-2 font-mono">{s.dueDate}</td>
                    <td className="px-3 py-2 text-center">
                      <Badge variant={s.daysRemaining < 0 ? 'danger' : 'warning'}>{s.status}</Badge>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-charcoal-900">
                      {formatINR(s.balanceAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-qbgray-border">
          <Button
            variant="outline"
            size="sm"
            icon={<Clock className="w-3.5 h-3.5" />}
            onClick={() => {
              if (onSnooze) onSnooze(30);
              onClose();
            }}
          >
            Snooze 30 mins
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" icon={<Check className="w-3.5 h-3.5" />} onClick={onClose}>
              Acknowledge
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onNavigateToOutstanding();
              }}
            >
              View Debtors & Creditors
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
export default OverdueModal;
