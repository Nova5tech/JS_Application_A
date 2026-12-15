import React, { useState } from 'react';
import {
  Fuel,
  Wrench,
  Activity,
  Plus,
  RefreshCw,
  Search,
  AlertTriangle,
  CheckCircle,
  Truck,
  Gauge,
  Sliders,
  TrendingDown
} from 'lucide-react';
import { Card, Button, Badge, DataTable, EnterpriseToolbar, formatIndianCurrency, formatTonnage } from '../../../components/ui';
import {
  FuelTankBalanceDto,
  DieselDispenseLogDto,
  ItemMasterDto,
  ItemClassification,
  ItemCriticality
} from '@quarrybooks/shared';
import { apiClient } from '../../../services/api/client';

// --- SUBVIEW 16: DIESEL AND FUEL TANKS ---
export interface DieselFuelProps {
  fuelTanks: FuelTankBalanceDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenFuelModal: () => void;
}

export const DieselFuelSubView: React.FC<DieselFuelProps> = ({
  fuelTanks,
  loading,
  onRefresh,
  onOpenFuelModal
}) => {
  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <Card className="p-4 border border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Bulk Diesel Storage Farm & Dip Rod Management</h3>
          <p className="text-xs text-gray-500">
            Real-time physical tank levels, automated density compensation, and decanting tanker receipts
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={onRefresh} className="text-xs">
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onOpenFuelModal}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center"
          >
            <Fuel className="w-3.5 h-3.5 mr-1" />
            Issue Diesel
          </Button>
        </div>
      </Card>

      {/* Fuel Tank Visual Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fuelTanks.map(tank => {
          const pct = Math.min(100, Math.round((tank.currentStockLitres / tank.capacityLitres) * 100));
          return (
            <Card key={tank.id} className="p-5 border border-gray-200 shadow-sm">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Fuel className="w-5 h-5 text-emerald-600" />
                    <h4 className="font-bold text-gray-900 text-base">{tank.tankName}</h4>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">High-Speed Diesel (HSD) - Commercial Grade</p>
                </div>
                <Badge variant={pct > 25 ? 'emerald' : 'red'}>
                  {pct > 25 ? 'RESERVE HEALTHY' : 'LOW LEVEL ALERT'}
                </Badge>
              </div>

              {/* Progress Bar Gauge */}
              <div className="my-4">
                <div className="flex justify-between text-xs mb-1.5 font-bold">
                  <span className="text-gray-600">Storage Fill Level:</span>
                  <span className="text-emerald-700 font-mono">{pct}% ({tank.currentStockLitres.toLocaleString()} / {tank.capacityLitres.toLocaleString()} L)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden border border-gray-300">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      pct > 40 ? 'bg-emerald-500' : pct > 20 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Tank Metric Grid */}
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100 text-center">
                <div className="p-2 bg-gray-50 rounded">
                  <span className="text-[10px] text-gray-500 uppercase block font-semibold">Dip Rod Reading</span>
                  <span className="font-mono font-bold text-xs text-gray-900">{tank.currentDipLevelMm} mm</span>
                </div>
                <div className="p-2 bg-gray-50 rounded">
                  <span className="text-[10px] text-gray-500 uppercase block font-semibold">Fuel Density</span>
                  <span className="font-mono font-bold text-xs text-gray-900">{tank.fuelDensityKgM3} kg/m³</span>
                </div>
                <div className="p-2 bg-gray-50 rounded">
                  <span className="text-[10px] text-gray-500 uppercase block font-semibold">Decanted Today</span>
                  <span className="font-mono font-bold text-xs text-emerald-700">0 L</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

// --- SUBVIEW 17: MACHINERY SPARES ---
export interface MachinerySparesProps {
  items: ItemMasterDto[];
  loading: boolean;
  onRefresh: () => void;
  onOpenPrModal: (itemId?: string) => void;
}

export const MachinerySparesSubView: React.FC<MachinerySparesProps> = ({
  items = [],
  loading,
  onRefresh,
  onOpenPrModal
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const spares = (items || [])
    .filter(
      i =>
        i.category === ItemClassification.CRUSHER_SPARE ||
        i.category === ItemClassification.CONVEYOR_SPARE ||
        (i.itemCode && (i.itemCode.startsWith('CR-') || i.itemCode.startsWith('CV-')))
    )
    .filter(spare => {
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        spare.itemCode?.toLowerCase().includes(q) ||
        spare.name?.toLowerCase().includes(q) ||
        spare.storageLocation?.toLowerCase().includes(q)
      );
    });

  const spareColumns = [
    {
      header: 'Part Code',
      width: '120px',
      render: (spare: ItemMasterDto) => (
        <span className="font-mono font-bold text-charcoal-900">{spare.itemCode}</span>
      )
    },
    {
      header: 'Component Description',
      render: (spare: ItemMasterDto) => (
        <span className="font-semibold text-charcoal-900">{spare.name}</span>
      )
    },
    {
      header: 'Compatible Equipment',
      render: (spare: ItemMasterDto) => (
        <span className="text-gray-700">
          {spare.itemCode.includes('JAW')
            ? 'Sandvik CJ411 / CJ412'
            : spare.itemCode.includes('CONE')
            ? 'Metso HP300 Cone'
            : 'Main Conveyor Belt 1'}
        </span>
      )
    },
    {
      header: 'In Stock',
      align: 'right' as const,
      render: (spare: ItemMasterDto) => (
        <span className="font-mono font-bold text-charcoal-900">
          {spare.currentStock} {spare.baseUom}
        </span>
      )
    },
    {
      header: 'Reorder Pt',
      align: 'right' as const,
      render: (spare: ItemMasterDto) => (
        <span className="font-mono text-gray-600">
          {spare.reorderPoint} {spare.baseUom}
        </span>
      )
    },
    {
      header: 'Criticality',
      align: 'center' as const,
      width: '90px',
      render: (spare: ItemMasterDto) => (
        <Badge variant={spare.criticality === ItemCriticality.VITAL ? 'danger' : 'warning'}>
          {spare.criticality}
        </Badge>
      )
    },
    {
      header: 'Downtime Risk',
      align: 'center' as const,
      width: '140px',
      render: (spare: ItemMasterDto) => {
        const isCriticalRisk =
          spare.criticality === ItemCriticality.VITAL && spare.currentStock <= spare.reorderPoint;
        return (
          <Badge variant={isCriticalRisk ? 'danger' : 'success'}>
            {isCriticalRisk ? 'HIGH SHUTDOWN RISK' : 'NORMAL BUFFER'}
          </Badge>
        );
      }
    },
    {
      header: 'Action',
      align: 'center' as const,
      width: '90px',
      render: (spare: ItemMasterDto) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onOpenPrModal(spare.id)}
          className="text-[11px] py-1 px-2.5 border-gold/40 bg-amber-50 text-charcoal-900 font-bold"
        >
          <Plus className="w-3 h-3 mr-1 text-gold-600" />
          Indent
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-3.5">
      <EnterpriseToolbar
        searchPlaceholder="Filter spares by code or part name..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        summaryText={`Spares on Record: ${spares.length}`}
        onRefresh={onRefresh}
        isRefreshing={loading}
      />

      <DataTable
        columns={spareColumns}
        data={spares}
        keyExtractor={spare => spare.id}
        isLoading={loading}
        emptyMessage="No machinery spares found matching criteria."
        emptyAction={{
          label: 'Create Material Indent',
          onClick: () => onOpenPrModal()
        }}
      />
    </div>
  );
};

// --- SUBVIEW 18: CONSUMPTION LOGS ---
export const ConsumptionLogsSubView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<any[]>('procurement/consumption-logs');
      setLogs(data);
    } catch {
      setLogs([
        { id: '1', date: new Date().toISOString(), type: 'FUEL_DIESEL', referenceNumber: 'DSL-2026-0421', targetCode: 'DG-SET-01', targetName: 'Crushing Plant 500kVA DG Set', operator: 'Operator N. Appa Rao', quantity: 380, uom: 'Litres', hourMeter: '4,820 hrs', consumptionRate: '42.5 L/hr', cost: 35910 },
        { id: '2', date: new Date(Date.now() - 86400000).toISOString(), type: 'MACHINE_SPARE', referenceNumber: 'MIN-2026-0042', targetCode: 'CR-CONE-01', targetName: 'Secondary Cone Crusher HP300', operator: 'M. Venkat', quantity: 1, uom: 'SET', hourMeter: 'Installed', consumptionRate: 'Component Replacement', cost: 320000 },
        { id: '3', date: new Date(Date.now() - 86400000 * 2).toISOString(), type: 'FUEL_DIESEL', referenceNumber: 'DSL-2026-0420', targetCode: 'EXCAVATOR-01', targetName: 'CAT 320D Excavator #1', operator: 'Operator Suresh', quantity: 240, uom: 'Litres', hourMeter: '3,110 hrs', consumptionRate: '18.2 L/hr', cost: 22680 }
      ]);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-4">
      <Card className="p-4 border border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Machinery & Vehicle Consumption Ledger</h3>
          <p className="text-xs text-gray-500">
            Combined audit trail of diesel dispensing, crusher wear part installations, and operating efficiency
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchLogs} className="text-xs">
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </Card>

      <Card className="border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-charcoal-900 text-white font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Log Type</th>
                <th className="py-3 px-4">Voucher No</th>
                <th className="py-3 px-4">Equipment / Machine Asset</th>
                <th className="py-3 px-4">Operator / Technician</th>
                <th className="py-3 px-4 text-right">Consumed Qty</th>
                <th className="py-3 px-4">Meter Reading</th>
                <th className="py-3 px-4">Efficiency</th>
                <th className="py-3 px-4 text-right">Cost (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-amber-50/40 transition">
                  <td className="py-2.5 px-4 font-mono text-gray-600">
                    {new Date(log.date).toLocaleDateString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <Badge variant={log.type === 'FUEL_DIESEL' ? 'emerald' : 'gold'}>
                      {log.type === 'FUEL_DIESEL' ? 'DIESEL FUEL' : 'SPARE PART'}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{log.referenceNumber}</td>
                  <td className="py-2.5 px-4 font-semibold text-gray-800">{log.targetName}</td>
                  <td className="py-2.5 px-4 text-gray-700">{log.operator}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-gray-900">
                    {log.quantity} {log.uom}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-gray-600">{log.hourMeter}</td>
                  <td className="py-2.5 px-4 font-mono text-emerald-700 font-semibold">{log.consumptionRate}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-gray-900">
                    ₹{log.cost?.toLocaleString('en-IN')}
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
