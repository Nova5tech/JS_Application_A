import React, { useState } from 'react';
import {
  ArrowUpRight,
  Truck,
  ArrowLeftRight,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  Eye,
  CheckCircle2,
  Calendar,
  Building2,
  Warehouse
} from 'lucide-react';
import { Card, Button, Badge, Modal, DataTable, EnterpriseToolbar, formatIndianCurrency, formatTonnage } from '../../../components/ui';
import {
  MaterialIssueNoteDto,
  StockTransferNoteDto,
  MaterialReturnNoteDto,
  StockTransferStatus,
  IssueStatus
} from '@quarrybooks/shared';
import { apiClient } from '../../../services/api/client';

// --- SUBVIEW 12: MATERIAL ISSUES (MIN) ---
export interface MaterialIssuesProps {
  materialIssues: MaterialIssueNoteDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenCreateMinModal: () => void;
}

export const MaterialIssuesSubView: React.FC<MaterialIssuesProps> = ({
  materialIssues,
  loading,
  onRefresh,
  onOpenCreateMinModal
}) => {
  const [search, setSearch] = useState('');
  const [selectedMin, setSelectedMin] = useState<MaterialIssueNoteDto | null>(null);

  const filtered = materialIssues.filter(min =>
    min.issueNumber.toLowerCase().includes(search.toLowerCase()) ||
    min.department.toLowerCase().includes(search.toLowerCase()) ||
    (min.equipmentName && min.equipmentName.toLowerCase().includes(search.toLowerCase())) ||
    min.issuedToPerson.toLowerCase().includes(search.toLowerCase())
  );

  const minColumns = [
    {
      header: 'MIN Number',
      width: '120px',
      render: (min: MaterialIssueNoteDto) => (
        <span className="font-mono font-bold text-charcoal-900">{min.issueNumber}</span>
      )
    },
    {
      header: 'Issue Date',
      width: '100px',
      render: (min: MaterialIssueNoteDto) => (
        <span className="font-mono text-gray-600">{new Date(min.issueDate).toLocaleDateString()}</span>
      )
    },
    {
      header: 'Department / Section',
      render: (min: MaterialIssueNoteDto) => (
        <span className="font-semibold text-charcoal-900">{min.department}</span>
      )
    },
    {
      header: 'Allocated Asset',
      render: (min: MaterialIssueNoteDto) => (
        <span className="text-gray-700">{min.equipmentName || 'General Plant Overhaul'}</span>
      )
    },
    {
      header: 'Issued To',
      render: (min: MaterialIssueNoteDto) => (
        <span className="text-charcoal-800 font-medium">{min.issuedToPerson}</span>
      )
    },
    {
      header: 'Issued Materials',
      render: (min: MaterialIssueNoteDto) => (
        <div className="text-gray-900 truncate max-w-xs" title={min.items.map(i => `${i.itemName} (${i.quantity} ${i.uom})`).join(', ')}>
          {min.items.map(i => `${i.itemName} (${i.quantity} ${i.uom})`).join(', ')}
        </div>
      )
    },
    {
      header: 'Cost (₹)',
      align: 'right' as const,
      render: (min: MaterialIssueNoteDto) => (
        <span className="font-mono font-bold text-charcoal-950">{formatIndianCurrency(min.totalCost)}</span>
      )
    },
    {
      header: 'Status',
      align: 'center' as const,
      width: '100px',
      render: (min: MaterialIssueNoteDto) => (
        <Badge variant={min.status === 'POSTED' ? 'success' : 'gold'}>{min.status}</Badge>
      )
    },
    {
      header: 'Action',
      align: 'center' as const,
      width: '90px',
      render: (min: MaterialIssueNoteDto) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedMin(min)}
          className="text-[11px] py-1 px-2.5"
        >
          <Eye className="w-3 h-3 mr-1" />
          Details
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-3.5">
      <EnterpriseToolbar
        searchPlaceholder="Search MIN, machine, recipient..."
        searchValue={search}
        onSearchChange={setSearch}
        summaryText={`Total Issues: ${materialIssues.length}`}
        onRefresh={onRefresh}
        isRefreshing={loading}
        primaryAction={{
          label: 'New Store Issue (MIN)',
          icon: <Plus className="w-3.5 h-3.5 mr-1" />,
          onClick: onOpenCreateMinModal
        }}
      />

      <DataTable
        columns={minColumns}
        data={filtered}
        keyExtractor={min => min.id}
        isLoading={loading}
        emptyMessage="No Material Issue Notes found matching search criteria."
      />

      {/* MIN View Modal */}
      {selectedMin && (
        <Modal
          isOpen={!!selectedMin}
          onClose={() => setSelectedMin(null)}
          title={`Material Issue Note: ${selectedMin.issueNumber}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded border border-gray-200">
              <div>
                <span className="text-gray-500 block">Department / Cost Center</span>
                <span className="font-bold text-gray-900">{selectedMin.department} / {selectedMin.costCenter}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Machine Allocation</span>
                <span className="font-bold text-gray-900">{selectedMin.equipmentName || 'General Processing'}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Issued To</span>
                <span className="font-medium text-gray-800">{selectedMin.issuedToPerson}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Storekeeper Authorization</span>
                <span className="font-medium text-emerald-800">{selectedMin.issuedByUserName}</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-2">Deducted Stores Inventory</h4>
              <table className="w-full text-left border border-gray-200 rounded">
                <thead className="bg-gray-100 text-[11px] font-bold">
                  <tr>
                    <th className="p-2">Item Code</th>
                    <th className="p-2">Description</th>
                    <th className="p-2 text-right">Quantity</th>
                    <th className="p-2 text-right">Unit Rate (₹)</th>
                    <th className="p-2 text-right">Total Cost (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedMin.items.map(item => (
                    <tr key={item.id}>
                      <td className="p-2 font-mono font-bold">{item.itemCode}</td>
                      <td className="p-2">{item.itemName}</td>
                      <td className="p-2 text-right font-mono font-bold text-red-600">-{item.quantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono">₹{item.unitRate}</td>
                      <td className="p-2 text-right font-mono font-bold">₹{item.totalCost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-200">
              <Button variant="outline" size="sm" onClick={() => setSelectedMin(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// --- SUBVIEW 13: MATERIAL DISPATCH (MDN) ---
export const MaterialDispatchSubView: React.FC = () => {
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDispatches = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<any[]>('procurement/dispatches');
      setDispatches(data);
    } catch {
      setDispatches([
        { id: '1', dispatchNumber: 'MDN-2026-0041', challanNumber: 'DC/26-27/0412', gatePassNumber: 'GP-OUT-2026-081', customerName: 'Navayuga Engineering Co Ltd', vehicleNumber: 'AP39TY4821', materialName: '20mm Crushed Blue Metal Aggregate', grossWeightMt: 38.45, tareWeightMt: 12.20, netWeightMt: 26.25, status: 'DISPATCHED_CONFIRMED' },
        { id: '2', dispatchNumber: 'MDN-2026-0042', challanNumber: 'DC/26-27/0413', gatePassNumber: 'GP-OUT-2026-082', customerName: 'L&T Construction - Highway Package 4', vehicleNumber: 'AP05TC1948', materialName: 'Manufactured Sand (M-Sand Concrete Grade)', grossWeightMt: 42.10, tareWeightMt: 13.50, netWeightMt: 28.60, status: 'DISPATCHED_CONFIRMED' },
        { id: '3', dispatchNumber: 'MDN-2026-0043', challanNumber: 'DC/26-27/0414', gatePassNumber: 'GP-OUT-2026-083', customerName: 'NCC Urban Infrastructure Ltd', vehicleNumber: 'TS08UE9211', materialName: '40mm Crushed Stone Aggregate', grossWeightMt: 40.80, tareWeightMt: 12.80, netWeightMt: 28.00, status: 'DISPATCHED_CONFIRMED' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchDispatches();
  }, []);

  return (
    <div className="space-y-4">
      <Card className="p-4 border border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Material Dispatch Notes (MDN) & Stock Reductions</h3>
          <p className="text-xs text-gray-500">
            Outward dispatches linked to sales delivery challans, electronic weighbridge slips, and gate exit passes
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchDispatches} className="text-xs">
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </Card>

      <Card className="border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-charcoal-900 text-white font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Dispatch No</th>
                <th className="py-3 px-4">Challan / Gate Pass</th>
                <th className="py-3 px-4">Customer Account</th>
                <th className="py-3 px-4">Vehicle No</th>
                <th className="py-3 px-4">Dispatched Material</th>
                <th className="py-3 px-4 text-right">Gross (MT)</th>
                <th className="py-3 px-4 text-right">Tare (MT)</th>
                <th className="py-3 px-4 text-right">Net Weight (MT)</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dispatches.map(item => (
                <tr key={item.id} className="hover:bg-amber-50/40 transition">
                  <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{item.dispatchNumber}</td>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-gray-900 block">{item.challanNumber}</span>
                    <span className="text-[10px] text-gray-400 font-mono">{item.gatePassNumber}</span>
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-gray-800">{item.customerName}</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{item.vehicleNumber}</td>
                  <td className="py-2.5 px-4 text-gray-700">{item.materialName}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-gray-500">{item.grossWeightMt}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-gray-500">{item.tareWeightMt}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-red-600">
                    -{item.netWeightMt} MT
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <Badge variant="emerald">CONFIRMED</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// --- SUBVIEW 14: STOCK TRANSFERS (STN) ---
export interface StockTransfersProps {
  stockTransfers: StockTransferNoteDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenCreateTransferModal: () => void;
  onReceiveTransfer: (id: string) => void;
}

export const StockTransfersSubView: React.FC<StockTransfersProps> = ({
  stockTransfers,
  loading,
  onRefresh,
  onOpenCreateTransferModal,
  onReceiveTransfer
}) => {
  return (
    <div className="space-y-4">
      <Card className="p-4 border border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Internal Stock Transfers (STN)</h3>
          <p className="text-xs text-gray-500">Movements across stockpiles, secondary screening yards, and central warehouse</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={onRefresh} className="text-xs">
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenCreateTransferModal}
            className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold text-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            New Stock Transfer
          </Button>
        </div>
      </Card>

      <Card className="border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-charcoal-900 text-white font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">STN Number</th>
                <th className="py-3 px-4">Transfer Date</th>
                <th className="py-3 px-4">Source Location</th>
                <th className="py-3 px-4">Destination Location</th>
                <th className="py-3 px-4">Transferred Material</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stockTransfers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    <ArrowLeftRight className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-800">No active stock transfers recorded.</p>
                  </td>
                </tr>
              ) : (
                stockTransfers.map(stn => (
                  <tr key={stn.id} className="hover:bg-amber-50/40 transition">
                    <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{stn.transferNumber}</td>
                    <td className="py-2.5 px-4 font-mono text-gray-600">
                      {new Date(stn.transferDate).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-4 text-gray-700 font-medium">{stn.sourceLocation}</td>
                    <td className="py-2.5 px-4 text-emerald-800 font-medium">{stn.destinationLocation}</td>
                    <td className="py-2.5 px-4">
                      {stn.items.map(i => `${i.itemName} (${i.quantity} ${i.uom})`).join(', ')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-gray-900">
                      {stn.items.reduce((acc, i) => acc + i.quantity, 0)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <Badge
                        variant={
                          stn.status === StockTransferStatus.RECEIVED
                            ? 'emerald'
                            : stn.status === StockTransferStatus.IN_TRANSIT
                            ? 'amber'
                            : 'gold'
                        }
                      >
                        {stn.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      {stn.status === StockTransferStatus.IN_TRANSIT ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onReceiveTransfer(stn.id)}
                          className="text-[11px] py-1 px-2.5 border-emerald-500 text-emerald-700 font-bold"
                        >
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Receive
                        </Button>
                      ) : (
                        <span className="text-gray-400 font-mono text-[11px]">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// --- SUBVIEW 15: MATERIAL RETURNS (MRtn) ---
export interface MaterialReturnsProps {
  materialReturns: MaterialReturnNoteDto[];
  loading: boolean;
  onRefresh: () => void;
}

export const MaterialReturnsSubView: React.FC<MaterialReturnsProps> = ({
  materialReturns,
  loading,
  onRefresh
}) => {
  return (
    <div className="space-y-4">
      <Card className="p-4 border border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Material Returns to Stores (MRtn)</h3>
          <p className="text-xs text-gray-500">Unconsumed lubricants, salvageable crusher spares, or uninstalled components restored to stock</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRefresh} className="text-xs">
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </Card>

      <Card className="border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-charcoal-900 text-white font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Return No</th>
                <th className="py-3 px-4">Return Date</th>
                <th className="py-3 px-4">Original MIN No</th>
                <th className="py-3 px-4">Returned Item</th>
                <th className="py-3 px-4 text-right">Restored Qty</th>
                <th className="py-3 px-4 text-right">Restored Value (₹)</th>
                <th className="py-3 px-4">Returned By</th>
                <th className="py-3 px-4">Storage Bay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {materialReturns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    <PackageCheck className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-800">No material returns on record.</p>
                  </td>
                </tr>
              ) : (
                materialReturns.map(ret => (
                  <tr key={ret.id} className="hover:bg-amber-50/40 transition">
                    <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{ret.returnNumber}</td>
                    <td className="py-2.5 px-4 font-mono text-gray-600">
                      {new Date(ret.returnDate).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-gray-700">{ret.originalMinNumber || '—'}</td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-gray-900 block">{ret.itemCode}</span>
                      <span className="text-[11px] text-gray-500">{ret.itemName}</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-700">
                      +{ret.quantity} {ret.uom}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-gray-900">
                      ₹{ret.totalRestoredCost?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-gray-700">{ret.returnedByPerson}</td>
                    <td className="py-2.5 px-4 text-gray-600">{ret.destinationLocation}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
