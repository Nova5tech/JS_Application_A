import React, { useState } from 'react';
import {
  FileText,
  ShoppingCart,
  ArrowDownLeft,
  RotateCcw,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  Printer,
  Eye,
  FileCheck,
  Building2,
  Calendar,
  Truck
} from 'lucide-react';
import { Card, Button, Badge, Modal, DataTable, EnterpriseToolbar, formatIndianCurrency, formatTonnage } from '../../../components/ui';
import {
  PurchaseRequisitionDto,
  PurchaseOrderDto,
  GoodsReceiptNoteDto,
  PurchaseReturnNoteDto,
  RequisitionStatus,
  PoStatus,
  GrnStatus
} from '@quarrybooks/shared';

// --- SUBVIEW 8: MATERIAL REQUISITIONS (PR) ---
export interface RequisitionsProps {
  requisitions: PurchaseRequisitionDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenCreateModal: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export const RequisitionsSubView: React.FC<RequisitionsProps> = ({
  requisitions,
  loading,
  onRefresh,
  onOpenCreateModal,
  onApprove,
  onReject
}) => {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [selectedPr, setSelectedPr] = useState<PurchaseRequisitionDto | null>(null);

  const filtered = requisitions.filter(pr => {
    const matchStatus = filterStatus === 'ALL' || pr.status === filterStatus;
    const matchSearch =
      pr.requisitionNumber.toLowerCase().includes(search.toLowerCase()) ||
      pr.department.toLowerCase().includes(search.toLowerCase()) ||
      pr.items.some(i => i.itemName.toLowerCase().includes(search.toLowerCase()));
    return matchStatus && matchSearch;
  });

  const columns = [
    {
      header: 'Indent No',
      width: '120px',
      render: (pr: PurchaseRequisitionDto) => (
        <span className="font-mono font-bold text-charcoal-900">{pr.requisitionNumber}</span>
      )
    },
    {
      header: 'Department / Cost Center',
      render: (pr: PurchaseRequisitionDto) => (
        <div>
          <span className="font-semibold text-charcoal-900 block">{pr.department}</span>
          <span className="text-[10px] text-gray-500 font-mono">{pr.costCenter}</span>
        </div>
      )
    },
    {
      header: 'Requested Item(s)',
      render: (pr: PurchaseRequisitionDto) => (
        <div className="font-medium text-charcoal-900 truncate max-w-sm" title={pr.items.map(i => `${i.itemName} (${i.requiredQuantity} ${i.uom})`).join(', ')}>
          {pr.items.map(i => `${i.itemName} (${i.requiredQuantity} ${i.uom})`).join(', ')}
        </div>
      )
    },
    {
      header: 'Required Date',
      width: '110px',
      render: (pr: PurchaseRequisitionDto) => (
        <span className="font-mono text-gray-600">
          {pr.requiredDate ? new Date(pr.requiredDate).toLocaleDateString() : 'Immediate'}
        </span>
      )
    },
    {
      header: 'Priority',
      align: 'center' as const,
      width: '90px',
      render: (pr: PurchaseRequisitionDto) => (
        <Badge
          variant={
            pr.priority === 'EMERGENCY'
              ? 'danger'
              : pr.priority === 'HIGH'
              ? 'warning'
              : 'neutral'
          }
        >
          {pr.priority}
        </Badge>
      )
    },
    {
      header: 'Status',
      align: 'center' as const,
      width: '110px',
      render: (pr: PurchaseRequisitionDto) => (
        <Badge
          variant={
            pr.status === RequisitionStatus.APPROVED
              ? 'success'
              : pr.status === RequisitionStatus.PO_GENERATED
              ? 'charcoal'
              : pr.status === RequisitionStatus.REJECTED
              ? 'danger'
              : 'gold'
          }
        >
          {pr.status}
        </Badge>
      )
    },
    {
      header: 'Actions',
      align: 'center' as const,
      width: '170px',
      render: (pr: PurchaseRequisitionDto) => {
        const isPending = pr.status === RequisitionStatus.SUBMITTED || pr.status === RequisitionStatus.DRAFT;
        return (
          <div className="flex items-center justify-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedPr(pr)}
              className="text-[11px] py-1 px-2"
            >
              <Eye className="w-3 h-3 mr-1" />
              View
            </Button>

            {isPending && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onApprove(pr.id)}
                  className="text-[11px] py-1 px-2 font-bold"
                >
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Approve
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onReject(pr.id)}
                  className="text-[11px] py-1 px-2 border-red-300 text-red-700 hover:bg-red-50"
                >
                  Reject
                </Button>
              </>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-3.5">
      <EnterpriseToolbar
        searchPlaceholder="Search requisitions, items, department..."
        searchValue={search}
        onSearchChange={setSearch}
        filters={
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="text-xs border border-qbgray-border rounded-md px-3 py-1.5 bg-white text-charcoal-800 focus:outline-none focus:border-gold font-medium"
          >
            <option value="ALL">All Statuses ({requisitions.length})</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted / Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="PO_GENERATED">PO Generated</option>
            <option value="REJECTED">Rejected</option>
          </select>
        }
        summaryText={`Showing ${filtered.length} of ${requisitions.length} indents`}
        onRefresh={onRefresh}
        isRefreshing={loading}
        primaryAction={{
          label: 'New Indent (PR)',
          icon: <Plus className="w-3.5 h-3.5 mr-1" />,
          onClick: onOpenCreateModal
        }}
      />

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={pr => pr.id}
        isLoading={loading}
        emptyMessage="No material indents match your filter criteria."
      />

      {/* PR Details View Modal */}
      {selectedPr && (
        <Modal
          isOpen={!!selectedPr}
          onClose={() => setSelectedPr(null)}
          title={`Indent Summary: ${selectedPr.requisitionNumber}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded border border-gray-200">
              <div>
                <span className="text-gray-500 block">Department</span>
                <span className="font-bold text-gray-900">{selectedPr.department}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Cost Center</span>
                <span className="font-bold text-gray-900">{selectedPr.costCenter}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Priority</span>
                <Badge variant={selectedPr.priority === 'EMERGENCY' ? 'red' : 'amber'}>
                  {selectedPr.priority}
                </Badge>
              </div>
              <div>
                <span className="text-gray-500 block">Status</span>
                <Badge variant="gold">{selectedPr.status}</Badge>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-2">Requested Material Items</h4>
              <table className="w-full text-left border border-gray-200 rounded">
                <thead className="bg-gray-100 text-[11px] font-bold">
                  <tr>
                    <th className="p-2">Item Code</th>
                    <th className="p-2">Description</th>
                    <th className="p-2 text-right">Required Qty</th>
                    <th className="p-2 text-right">Est Rate (₹)</th>
                    <th className="p-2 text-right">Est Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedPr.items.map(item => (
                    <tr key={item.id}>
                      <td className="p-2 font-mono font-bold">{item.itemCode}</td>
                      <td className="p-2">{item.itemName}</td>
                      <td className="p-2 text-right font-mono font-bold">{item.requiredQuantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono">₹{item.estimatedRate}</td>
                      <td className="p-2 text-right font-mono font-bold">₹{item.estimatedAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-200">
              <Button variant="outline" size="sm" onClick={() => setSelectedPr(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// --- SUBVIEW 9: PURCHASE ORDERS (PO) ---
export interface PurchaseOrdersProps {
  purchaseOrders: PurchaseOrderDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenCreatePoModal: () => void;
}

export const PurchaseOrdersSubView: React.FC<PurchaseOrdersProps> = ({
  purchaseOrders,
  loading,
  onRefresh,
  onOpenCreatePoModal
}) => {
  const [search, setSearch] = useState('');
  const [selectedPo, setSelectedPo] = useState<PurchaseOrderDto | null>(null);

  const filtered = purchaseOrders.filter(po =>
    po.poNumber.toLowerCase().includes(search.toLowerCase()) ||
    po.supplierName.toLowerCase().includes(search.toLowerCase())
  );

  const poColumns = [
    {
      header: 'PO Number',
      width: '130px',
      render: (po: PurchaseOrderDto) => (
        <span className="font-mono font-bold text-charcoal-900">{po.poNumber}</span>
      )
    },
    {
      header: 'PO Date',
      width: '100px',
      render: (po: PurchaseOrderDto) => (
        <span className="font-mono text-gray-600">{new Date(po.poDate).toLocaleDateString()}</span>
      )
    },
    {
      header: 'Supplier Account',
      render: (po: PurchaseOrderDto) => (
        <span className="font-semibold text-charcoal-900">{po.supplierName}</span>
      )
    },
    {
      header: 'Expected Delivery',
      width: '120px',
      render: (po: PurchaseOrderDto) => (
        <span className="font-mono text-gray-600">
          {po.expectedDeliveryDate ? new Date(po.expectedDeliveryDate).toLocaleDateString() : 'Standard'}
        </span>
      )
    },
    {
      header: 'Taxable (₹)',
      align: 'right' as const,
      render: (po: PurchaseOrderDto) => (
        <span className="font-mono text-gray-700">{formatIndianCurrency(po.totalTaxableAmount)}</span>
      )
    },
    {
      header: 'Total Net (₹)',
      align: 'right' as const,
      render: (po: PurchaseOrderDto) => (
        <span className="font-mono font-bold text-charcoal-950">{formatIndianCurrency(po.totalNetAmount)}</span>
      )
    },
    {
      header: 'Fulfillment',
      align: 'center' as const,
      width: '130px',
      render: (po: PurchaseOrderDto) => (
        <Badge
          variant={
            po.status === PoStatus.FULFILLED
              ? 'success'
              : po.status === PoStatus.PARTIALLY_FULFILLED
              ? 'warning'
              : 'gold'
          }
        >
          {po.status}
        </Badge>
      )
    },
    {
      header: 'Action',
      align: 'center' as const,
      width: '90px',
      render: (po: PurchaseOrderDto) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedPo(po)}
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
        searchPlaceholder="Search PO by number, supplier..."
        searchValue={search}
        onSearchChange={setSearch}
        summaryText={`Total Orders: ${purchaseOrders.length}`}
        onRefresh={onRefresh}
        isRefreshing={loading}
        primaryAction={{
          label: 'New Purchase Order',
          icon: <Plus className="w-3.5 h-3.5 mr-1" />,
          onClick: onOpenCreatePoModal
        }}
      />

      <DataTable
        columns={poColumns}
        data={filtered}
        keyExtractor={po => po.id}
        isLoading={loading}
        emptyMessage="No Purchase Orders on record. Approved requisitions can be converted to official POs."
      />

      {/* PO View Modal */}
      {selectedPo && (
        <Modal
          isOpen={!!selectedPo}
          onClose={() => setSelectedPo(null)}
          title={`Purchase Order: ${selectedPo.poNumber}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded border border-gray-200">
              <div>
                <span className="text-gray-500 block">Supplier</span>
                <span className="font-bold text-gray-900">{selectedPo.supplierName}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Payment Terms</span>
                <span className="font-semibold text-gray-800">{selectedPo.paymentTerms || '30 Days Credit'}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Status</span>
                <Badge variant="gold">{selectedPo.status}</Badge>
              </div>
              <div>
                <span className="text-gray-500 block">Delivery Location</span>
                <span className="font-medium text-gray-800">{selectedPo.deliveryLocation || 'Quarry Central Store'}</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-2">Order Line Items & Delivery Status</h4>
              <table className="w-full text-left border border-gray-200 rounded">
                <thead className="bg-gray-100 text-[11px] font-bold">
                  <tr>
                    <th className="p-2">Item Code</th>
                    <th className="p-2">Description</th>
                    <th className="p-2 text-right">Ordered</th>
                    <th className="p-2 text-right">Received</th>
                    <th className="p-2 text-right">Pending</th>
                    <th className="p-2 text-right">Unit Rate (₹)</th>
                    <th className="p-2 text-right">Total Net (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedPo.items.map(item => (
                    <tr key={item.id}>
                      <td className="p-2 font-mono font-bold">{item.itemCode}</td>
                      <td className="p-2">{item.itemName}</td>
                      <td className="p-2 text-right font-mono font-bold">{item.orderedQuantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono text-emerald-600">{item.receivedQuantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono text-amber-600 font-bold">{item.pendingQuantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono">₹{item.unitRate}</td>
                      <td className="p-2 text-right font-mono font-bold">₹{item.netAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-gray-200">
              <span className="text-gray-500">
                GST Tax Total: <strong className="text-gray-900 font-mono">₹{selectedPo.totalTaxAmount?.toLocaleString('en-IN')}</strong>
              </span>
              <div className="space-x-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedPo(null)}>
                  Close
                </Button>
                <Button variant="primary" size="sm" onClick={() => window.print()} className="bg-charcoal-900 text-white font-bold">
                  <Printer className="w-3.5 h-3.5 mr-1" />
                  Print PO Slip
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// --- SUBVIEW 10: GOODS RECEIPTS (GRN) ---
export interface GoodsReceiptsProps {
  goodsReceipts: GoodsReceiptNoteDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenCreateGrnModal: () => void;
}

export const GoodsReceiptsSubView: React.FC<GoodsReceiptsProps> = ({
  goodsReceipts,
  loading,
  onRefresh,
  onOpenCreateGrnModal
}) => {
  const [search, setSearch] = useState('');
  const [selectedGrn, setSelectedGrn] = useState<GoodsReceiptNoteDto | null>(null);

  const filtered = goodsReceipts.filter(grn =>
    grn.grnNumber.toLowerCase().includes(search.toLowerCase()) ||
    grn.supplierName.toLowerCase().includes(search.toLowerCase()) ||
    (grn.vehicleNumber && grn.vehicleNumber.toLowerCase().includes(search.toLowerCase()))
  );

  const grnColumns = [
    {
      header: 'GRN Number',
      width: '130px',
      render: (grn: GoodsReceiptNoteDto) => (
        <span className="font-mono font-bold text-charcoal-900">{grn.grnNumber}</span>
      )
    },
    {
      header: 'Receipt Date',
      width: '100px',
      render: (grn: GoodsReceiptNoteDto) => (
        <span className="font-mono text-gray-600">{new Date(grn.receivedDate).toLocaleDateString()}</span>
      )
    },
    {
      header: 'Supplier Account',
      render: (grn: GoodsReceiptNoteDto) => (
        <span className="font-semibold text-charcoal-900">{grn.supplierName}</span>
      )
    },
    {
      header: 'PO Reference',
      width: '120px',
      render: (grn: GoodsReceiptNoteDto) => (
        <span className="font-mono text-gray-700">{grn.poNumber || 'Direct GRN'}</span>
      )
    },
    {
      header: 'Vehicle / Challan',
      render: (grn: GoodsReceiptNoteDto) => (
        <div>
          <span className="font-mono font-semibold text-charcoal-900 block">{grn.vehicleNumber || '—'}</span>
          <span className="text-[10px] text-gray-400 font-mono">DC: {grn.challanNumber || 'N/A'}</span>
        </div>
      )
    },
    {
      header: 'Accepted Qty',
      align: 'right' as const,
      render: (grn: GoodsReceiptNoteDto) => {
        const totalAccepted = grn.items.reduce((acc, i) => acc + (Number(i.acceptedQuantity) || 0), 0);
        return <span className="font-mono font-bold text-emerald-700">{totalAccepted.toLocaleString('en-IN')}</span>;
      }
    },
    {
      header: 'Rejected Qty',
      align: 'right' as const,
      render: (grn: GoodsReceiptNoteDto) => {
        const totalRejected = grn.items.reduce((acc, i) => acc + (Number(i.rejectedQuantity) || 0), 0);
        return (
          <span className={`font-mono font-bold ${totalRejected > 0 ? 'text-red-600' : 'text-gray-400'}`}>
            {totalRejected > 0 ? totalRejected.toLocaleString('en-IN') : '0'}
          </span>
        );
      }
    },
    {
      header: 'Status',
      align: 'center' as const,
      width: '100px',
      render: (grn: GoodsReceiptNoteDto) => (
        <Badge variant={grn.status === 'COMPLETED' ? 'success' : 'gold'}>{grn.status}</Badge>
      )
    },
    {
      header: 'Action',
      align: 'center' as const,
      width: '90px',
      render: (grn: GoodsReceiptNoteDto) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedGrn(grn)}
          className="text-[11px] py-1 px-2.5"
        >
          <Eye className="w-3 h-3 mr-1" />
          View
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-3.5">
      <EnterpriseToolbar
        searchPlaceholder="Search GRN, challan, vehicle, supplier..."
        searchValue={search}
        onSearchChange={setSearch}
        summaryText={`Receipts: ${goodsReceipts.length}`}
        onRefresh={onRefresh}
        isRefreshing={loading}
        primaryAction={{
          label: 'Create GRN',
          icon: <Plus className="w-3.5 h-3.5 mr-1" />,
          onClick: onOpenCreateGrnModal
        }}
      />

      <DataTable
        columns={grnColumns}
        data={filtered}
        keyExtractor={grn => grn.id}
        isLoading={loading}
        emptyMessage="No Goods Receipt Notes found matching filter criteria."
      />

      {/* GRN View Modal */}
      {selectedGrn && (
        <Modal
          isOpen={!!selectedGrn}
          onClose={() => setSelectedGrn(null)}
          title={`Goods Receipt Note: ${selectedGrn.grnNumber}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded border border-gray-200">
              <div>
                <span className="text-gray-500 block">Supplier</span>
                <span className="font-bold text-gray-900">{selectedGrn.supplierName}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Challan Number</span>
                <span className="font-semibold text-gray-800">{selectedGrn.challanNumber}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Vehicle Number</span>
                <span className="font-mono font-bold text-gray-900">{selectedGrn.vehicleNumber || 'Standard'}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Weighbridge Slip</span>
                <span className="font-mono text-gray-800">{selectedGrn.weighbridgeTicketNumber || 'N/A'}</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-2">Quality Inspected Line Items</h4>
              <table className="w-full text-left border border-gray-200 rounded">
                <thead className="bg-gray-100 text-[11px] font-bold">
                  <tr>
                    <th className="p-2">Item Code</th>
                    <th className="p-2">Description</th>
                    <th className="p-2 text-right">Received</th>
                    <th className="p-2 text-right">Accepted</th>
                    <th className="p-2 text-right">Rejected</th>
                    <th className="p-2 text-right">Storage Bay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedGrn.items.map(item => (
                    <tr key={item.id}>
                      <td className="p-2 font-mono font-bold">{item.itemCode}</td>
                      <td className="p-2">{item.itemName}</td>
                      <td className="p-2 text-right font-mono">{item.receivedQuantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono font-bold text-emerald-700">{item.acceptedQuantity} {item.uom}</td>
                      <td className="p-2 text-right font-mono font-bold text-red-600">{item.rejectedQuantity} {item.uom}</td>
                      <td className="p-2 text-right text-gray-600">{item.storageLocation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
              <Button variant="outline" size="sm" onClick={() => setSelectedGrn(null)}>
                Close
              </Button>
              <Button variant="primary" size="sm" onClick={() => window.print()} className="bg-charcoal-900 text-white font-bold">
                <Printer className="w-3.5 h-3.5 mr-1" />
                Print GRN Note
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// --- SUBVIEW 11: PURCHASE RETURNS (PRN) ---
export interface PurchaseReturnsProps {
  purchaseReturns: PurchaseReturnNoteDto[];
  loading: boolean;
  onRefresh: () => void;
}

export const PurchaseReturnsSubView: React.FC<PurchaseReturnsProps> = ({
  purchaseReturns,
  loading,
  onRefresh
}) => {
  return (
    <div className="space-y-4">
      <Card className="p-4 border border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Purchase Returns & Supplier Rejections (PRN)</h3>
          <p className="text-xs text-gray-500">Defective or quarantined goods returned to vendors with Debit Note references</p>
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
                <th className="py-3 px-4">PRN Number</th>
                <th className="py-3 px-4">Return Date</th>
                <th className="py-3 px-4">Vendor / Supplier</th>
                <th className="py-3 px-4">Item Returned</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-right">Debit Rate (₹)</th>
                <th className="py-3 px-4 text-right">Debit Total (₹)</th>
                <th className="py-3 px-4">Return Justification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {purchaseReturns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    <RotateCcw className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-800">No purchase returns on record.</p>
                    <p className="text-xs text-gray-400 mt-0.5">Rejected materials from inspection are listed here.</p>
                  </td>
                </tr>
              ) : (
                purchaseReturns.map(ret => (
                  <tr key={ret.id} className="hover:bg-amber-50/40 transition">
                    <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{ret.returnNumber}</td>
                    <td className="py-2.5 px-4 font-mono text-gray-600">
                      {new Date(ret.returnDate).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-gray-800">{ret.supplierName}</td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-gray-900 block">{ret.itemCode}</span>
                      <span className="text-[11px] text-gray-500">{ret.itemName}</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-red-600">
                      {ret.returnedQuantity} {ret.uom}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-gray-600">
                      ₹{ret.debitUnitRate}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-gray-900">
                      ₹{ret.totalDebitAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-gray-600 max-w-xs truncate">{ret.reason}</td>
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
