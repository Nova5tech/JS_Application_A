import React from 'react';
import { Printer, X, CheckCircle, ShieldCheck, Download } from 'lucide-react';
import { Button } from '../../components/ui';
import { GateTripDto } from '@quarrybooks/shared';

interface GatePassModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: GateTripDto | null;
  companyName?: string;
  companyGstin?: string;
  companyAddress?: string;
}

export const GatePassModal: React.FC<GatePassModalProps> = ({
  isOpen,
  onClose,
  trip,
  companyName = 'Jetty Satyanarayana & Others',
  companyGstin = '37AAAAJ1234A1Z5',
  companyAddress = 'Sy. No. 142/2, Quarry Site, Stone Crushing Zone, Andhra Pradesh'
}) => {
  if (!isOpen || !trip) return null;

  const handlePrint = () => {
    window.print();
  };

  const isOutward = trip.direction === 'OUTWARD';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl border border-gray-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Action Bar */}
        <div className="bg-[#1A1A1A] text-white px-6 py-4 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-gold-400" />
            <span className="font-semibold text-lg tracking-wide">
              Official Printable Gate Pass — {trip.gatePassNumber || 'Draft'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="text-white border-gray-600 hover:bg-gray-800 flex items-center space-x-1"
            >
              <Printer className="w-4 h-4 mr-1 text-gold-400" />
              <span>Print Gate Pass</span>
            </Button>
            <button
              onClick={onClose}
              className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Pass Body */}
        <div id="printable-gate-pass" className="p-8 space-y-6 text-gray-900 bg-white">
          {/* Header */}
          <div className="text-center border-b pb-4 border-gray-200">
            <div className="inline-block px-3 py-1 bg-charcoal-900 text-gold-400 text-xs font-bold uppercase tracking-wider rounded mb-2">
              QuarryBooks Security & Gate Clearance
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900">{companyName}</h2>
            <p className="text-xs text-gray-600 mt-1">{companyAddress}</p>
            <p className="text-xs font-mono text-gray-700 mt-0.5">
              GSTIN: <span className="font-semibold">{companyGstin}</span> | State: Andhra Pradesh (37)
            </p>
          </div>

          {/* Pass Title & Barcode / Badge */}
          <div className="flex items-center justify-between bg-gray-50 p-3 rounded border border-gray-200">
            <div>
              <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Movement Type</span>
              <p className="text-base font-bold text-gray-900">
                {isOutward ? 'FINISHED GOODS OUTWARD DISPATCH' : 'RAW MATERIAL INWARD RECEIPT'}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Gate Pass No</span>
              <p className="text-base font-mono font-bold text-gold-600">
                {trip.gatePassNumber || `GP-PENDING`}
              </p>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="border border-gray-200 p-3 rounded">
              <span className="text-xs text-gray-500 block uppercase font-medium">Trip & Vehicle Details</span>
              <div className="mt-1 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">Trip Reference:</span>
                  <span className="font-mono font-medium">{trip.tripNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicle Number:</span>
                  <span className="font-mono font-bold text-gray-900">{trip.vehicleNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Driver Name:</span>
                  <span className="font-medium">{trip.driverName}</span>
                </div>
                {trip.driverPhone && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Driver Phone:</span>
                    <span className="font-mono">{trip.driverPhone}</span>
                  </div>
                )}
                {trip.transporterName && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transporter:</span>
                    <span className="font-medium">{trip.transporterName}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="border border-gray-200 p-3 rounded">
              <span className="text-xs text-gray-500 block uppercase font-medium">Material & Party</span>
              <div className="mt-1 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">Material Grade:</span>
                  <span className="font-semibold text-gray-900">{trip.materialName || 'Stone Aggregate'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{isOutward ? 'Customer:' : 'Supplier:'}</span>
                  <span className="font-medium">{trip.partyName || 'General / Spot'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Purpose:</span>
                  <span className="font-medium text-xs">{trip.purpose.replace(/_/g, ' ')}</span>
                </div>
                {trip.referenceDocNumber && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Reference Doc:</span>
                    <span className="font-mono font-medium">{trip.referenceDocNumber}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Weighment & Quantity Block */}
          <div className="border border-gray-200 rounded overflow-hidden">
            <div className="bg-charcoal-900 text-white px-4 py-2 text-xs font-bold uppercase tracking-wider flex justify-between">
              <span>Verified Weight / Quantity Breakdown</span>
              <span className="text-gold-400">Mode: {trip.measurementMode}</span>
            </div>
            <div className="p-4 grid grid-cols-3 gap-4 text-center divide-x divide-gray-200">
              <div>
                <span className="text-xs text-gray-500 block">Gross Weight</span>
                <span className="text-lg font-mono font-bold text-gray-900">
                  {trip.grossWeightMt !== undefined ? `${trip.grossWeightMt.toFixed(2)} MT` : '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-gray-500 block">Tare Weight</span>
                <span className="text-lg font-mono font-bold text-gray-700">
                  {trip.tareWeightMt !== undefined ? `${trip.tareWeightMt.toFixed(2)} MT` : '—'}
                </span>
              </div>
              <div className="bg-gold-50/50 -m-4 p-4">
                <span className="text-xs text-gold-800 font-bold block uppercase tracking-wider">
                  Net Dispatch Qty
                </span>
                <span className="text-xl font-mono font-bold text-gold-900">
                  {trip.netWeightMt !== undefined ? `${trip.netWeightMt.toFixed(2)} MT` : '0.00 MT'}
                </span>
              </div>
            </div>
          </div>

          {/* Timestamps */}
          <div className="flex justify-between text-xs text-gray-600 border-t pt-3">
            <div>
              <span>Gate Entry: </span>
              <span className="font-mono font-medium">
                {new Date(trip.entryTimestamp).toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span>Gate Exit: </span>
              <span className="font-mono font-medium">
                {trip.exitTimestamp ? new Date(trip.exitTimestamp).toLocaleString('en-IN') : 'Pending'}
              </span>
            </div>
            {trip.turnaroundMinutes !== undefined && (
              <div>
                <span>Turnaround Time: </span>
                <span className="font-mono font-semibold text-gray-900">{trip.turnaroundMinutes} mins</span>
              </div>
            )}
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-8 pt-8 border-t border-gray-300 text-center text-xs text-gray-600">
            <div>
              <div className="border-b border-gray-400 h-8 mb-1"></div>
              <span>Driver Signature</span>
            </div>
            <div>
              <div className="border-b border-gray-400 h-8 mb-1"></div>
              <span>Weighbridge Incharge</span>
            </div>
            <div>
              <div className="border-b border-gray-400 h-8 mb-1"></div>
              <span>Authorized Security / Gate Out</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-100 px-6 py-3 flex justify-end space-x-3 border-t border-gray-200">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={handlePrint} className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold">
            <Printer className="w-4 h-4 mr-2" />
            Print Copy
          </Button>
        </div>
      </div>
    </div>
  );
};
