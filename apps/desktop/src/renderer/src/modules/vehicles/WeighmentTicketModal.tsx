import React from 'react';
import { Printer, X, Scale } from 'lucide-react';
import { Button } from '../../components/ui';
import { WeighmentTicketDto } from '@quarrybooks/shared';

interface WeighmentTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: WeighmentTicketDto | null;
  companyName?: string;
}

export const WeighmentTicketModal: React.FC<WeighmentTicketModalProps> = ({
  isOpen,
  onClose,
  ticket,
  companyName = 'Jetty Stone Crushing Unit'
}) => {
  if (!isOpen || !ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl border border-gray-200 w-full max-w-lg overflow-hidden animate-in fade-in duration-150">
        <div className="bg-[#1A1A1A] text-white px-5 py-3 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center space-x-2">
            <Scale className="w-5 h-5 text-gold-400" />
            <span className="font-semibold text-base">Weighment Ticket — {ticket.ticketNumber}</span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-gray-900 bg-white font-sans">
          <div className="text-center border-b pb-3 border-gray-300">
            <h3 className="font-bold text-lg">{companyName}</h3>
            <p className="text-xs text-gray-500">ELECTRONIC WEIGHBRIDGE SLIP</p>
            <p className="text-xs font-mono mt-1 text-gold-700 font-bold">Ticket: {ticket.ticketNumber}</p>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-1 border-b border-gray-100">
              <span className="text-gray-600">Vehicle Number:</span>
              <span className="font-mono font-bold text-base">{ticket.vehicleNumber}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100">
              <span className="text-gray-600">Mode:</span>
              <span className="font-semibold">{ticket.mode} ({ticket.measurementBasis})</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100">
              <span className="text-gray-600">Date & Time:</span>
              <span className="font-mono">{new Date(ticket.ticketTimestamp).toLocaleString('en-IN')}</span>
            </div>
            {ticket.externalWeighbridgeName && (
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-600">External Weighbridge:</span>
                <span className="font-medium">{ticket.externalWeighbridgeName}</span>
              </div>
            )}
            {ticket.externalSlipNumber && (
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-600">External Slip No:</span>
                <span className="font-mono">{ticket.externalSlipNumber}</span>
              </div>
            )}
            {ticket.manualQuantity !== undefined && (
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-600">Declared Quantity:</span>
                <span className="font-mono font-bold">{ticket.manualQuantity} {ticket.manualUom}</span>
              </div>
            )}
          </div>

          {/* Weight Figures */}
          <div className="bg-gray-50 p-4 rounded border border-gray-200 space-y-2 text-sm">
            {ticket.grossWeightMt !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Gross Weight:</span>
                <span className="font-mono font-semibold">{ticket.grossWeightMt.toFixed(2)} MT</span>
              </div>
            )}
            {ticket.tareWeightMt !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Tare Weight:</span>
                <span className="font-mono font-semibold">{ticket.tareWeightMt.toFixed(2)} MT</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-gray-300 text-base font-bold text-gold-900">
              <span>NET WEIGHT:</span>
              <span className="font-mono text-lg">{ticket.netWeightMt.toFixed(2)} MT</span>
            </div>
          </div>

          <div className="flex justify-between text-xs text-gray-500 pt-4">
            <span>Operator: {ticket.weighbridgeOperatorName || 'System'}</span>
            <span>Printed by QuarryBooks</span>
          </div>
        </div>

        <div className="bg-gray-100 px-5 py-3 flex justify-end space-x-2 border-t border-gray-200">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" size="sm" onClick={handlePrint} className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold">
            <Printer className="w-4 h-4 mr-1" />
            Print Slip
          </Button>
        </div>
      </div>
    </div>
  );
};
