import React from 'react';
import { AlertCircle, ArrowRight, X } from 'lucide-react';
import { Modal, Button, Badge } from '../ui';

interface OverdueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToOutstanding: () => void;
  overdueAmount: number;
}

export const OverdueModal: React.FC<OverdueModalProps> = ({
  isOpen,
  onClose,
  onNavigateToOutstanding,
  overdueAmount
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Statutory Notice: Overdue Receivables" maxWidth="md">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <p className="font-bold">Customer Credit Balances Exceeding Credit Period</p>
            <p className="mt-1 text-amber-800 leading-relaxed">
              Customer accounts currently carry overdue invoices past 60/90 days totaling{' '}
              <strong className="font-mono font-bold text-navy-900">
                ₹ {overdueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </strong>
              . Check customer credit limits before issuing further outward dispatch challans.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-qbgray-border text-xs">
          <span className="text-gray-600">Total Critical Overdue (90+ Days):</span>
          <span className="font-mono font-bold text-red-600 text-sm font-tabular">
            ₹ {overdueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-qbgray-border">
          <Button variant="outline" size="sm" onClick={onClose}>
            Acknowledge & Close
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
            Review Ageing Schedule
          </Button>
        </div>
      </div>
    </Modal>
  );
};
export default OverdueModal;
