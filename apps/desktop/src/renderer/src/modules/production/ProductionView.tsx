import React, { useState, useEffect, useCallback } from 'react';
import {
  Factory,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Clock,
  Gauge
} from 'lucide-react';
import { Card, Button, Badge, DataTable, Input, Select, Modal } from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { ProductionRunDto } from '@quarrybooks/shared';

export const ProductionView: React.FC = () => {
  const [productionRuns, setProductionRuns] = useState<ProductionRunDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [runDate, setRunDate] = useState(new Date().toISOString().split('T')[0]);
  const [shift, setShift] = useState<'Day' | 'Night'>('Day');
  const [crusherUnit, setCrusherUnit] = useState('Crushing Plant Line 1');
  const [machineHours, setMachineHours] = useState('8.5');
  const [electricityKwh, setElectricityKwh] = useState('1240');
  const [rawBoulderConsumedMt, setRawBoulderConsumedMt] = useState('120.0');

  // Outputs (20mm, 10mm, 40mm, M-Sand, Dust)
  const [output20mm, setOutput20mm] = useState('52.0');
  const [output10mm, setOutput10mm] = useState('22.5');
  const [output40mm, setOutput40mm] = useState('0.0');
  const [outputMsand, setOutputMsand] = useState('38.0');
  const [outputDust, setOutputDust] = useState('0.0');

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Real-time calculations
  const rawConsumed = parseFloat(rawBoulderConsumedMt) || 0;
  const totalFinishedGoods =
    (parseFloat(output20mm) || 0) +
    (parseFloat(output10mm) || 0) +
    (parseFloat(output40mm) || 0) +
    (parseFloat(outputMsand) || 0) +
    (parseFloat(outputDust) || 0);

  const processLossMt = Math.max(0, rawConsumed - totalFinishedGoods);
  const yieldPct = rawConsumed > 0 ? (totalFinishedGoods / rawConsumed) * 100 : 0;
  const isAbnormalYield = yieldPct < 88.0 || yieldPct > 98.0;

  const fetchProductionRuns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<ProductionRunDto[]>('inventory/production');
      setProductionRuns(data || []);
    } catch {
      // Fallback seed
      setProductionRuns([
        {
          id: 'p-1',
          companyId: '50000000-0000-0000-0000-000000000001',
          runNumber: 'PROD/26-27/0001',
          runDate: '2026-05-12',
          shift: 'Day',
          crusherUnit: 'Crushing Plant Line 1',
          machineHours: 8.5,
          electricityKwh: 1240,
          rawMaterialId: '80000000-0000-0000-0000-000000000001',
          rawMaterialConsumedMt: 120.0,
          totalFinishedGoodsMt: 112.5,
          processLossMt: 7.5,
          yieldPercentage: 93.75,
          abnormalYieldFlag: false,
          outputs: [
            { materialId: '80000000-0000-0000-0000-000000000002', materialName: '20mm Graded Aggregate', gradeSize: '20mm', quantityProducedMt: 52.0, outputPercentage: 43.33 },
            { materialId: '80000000-0000-0000-0000-000000000003', materialName: 'M-Sand (Zone II)', gradeSize: 'M-Sand', quantityProducedMt: 38.0, outputPercentage: 31.67 },
            { materialId: '80000000-0000-0000-0000-000000000004', materialName: '10mm Graded Chips', gradeSize: '10mm', quantityProducedMt: 22.5, outputPercentage: 18.75 }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: 'p-2',
          companyId: '50000000-0000-0000-0000-000000000001',
          runNumber: 'PROD/26-27/0002',
          runDate: '2026-05-13',
          shift: 'Night',
          crusherUnit: 'Crushing Plant Line 1',
          machineHours: 7.0,
          electricityKwh: 1080,
          rawMaterialId: '80000000-0000-0000-0000-000000000001',
          rawMaterialConsumedMt: 95.0,
          totalFinishedGoodsMt: 89.0,
          processLossMt: 6.0,
          yieldPercentage: 93.68,
          abnormalYieldFlag: false,
          outputs: [
            { materialId: '80000000-0000-0000-0000-000000000002', materialName: '20mm Graded Aggregate', gradeSize: '20mm', quantityProducedMt: 44.0, outputPercentage: 46.32 },
            { materialId: '80000000-0000-0000-0000-000000000003', materialName: 'M-Sand (Zone II)', gradeSize: 'M-Sand', quantityProducedMt: 30.0, outputPercentage: 31.58 },
            { materialId: '80000000-0000-0000-0000-000000000004', materialName: '10mm Graded Chips', gradeSize: '10mm', quantityProducedMt: 15.0, outputPercentage: 15.79 }
          ],
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProductionRuns();
  }, [fetchProductionRuns]);

  const handleSaveProduction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (rawConsumed <= 0) {
      setFormError('Please enter valid raw material boulder quantity consumed');
      return;
    }
    if (totalFinishedGoods <= 0) {
      setFormError('At least one output grade quantity must be greater than zero');
      return;
    }
    if (totalFinishedGoods > rawConsumed) {
      setFormError('Total finished output cannot exceed raw boulder input (conservation of mass)');
      return;
    }

    const outputs = [
      { materialId: '80000000-0000-0000-0000-000000000002', materialName: '20mm Graded Aggregate', gradeSize: '20mm', quantityProducedMt: parseFloat(output20mm) || 0, outputPercentage: yieldPct > 0 ? ((parseFloat(output20mm) || 0) / rawConsumed) * 100 : 0 },
      { materialId: '80000000-0000-0000-0000-000000000003', materialName: 'M-Sand (Zone II)', gradeSize: 'M-Sand', quantityProducedMt: parseFloat(outputMsand) || 0, outputPercentage: yieldPct > 0 ? ((parseFloat(outputMsand) || 0) / rawConsumed) * 100 : 0 },
      { materialId: '80000000-0000-0000-0000-000000000004', materialName: '10mm Graded Chips', gradeSize: '10mm', quantityProducedMt: parseFloat(output10mm) || 0, outputPercentage: yieldPct > 0 ? ((parseFloat(output10mm) || 0) / rawConsumed) * 100 : 0 },
      { materialId: '80000000-0000-0000-0000-000000000006', materialName: '40mm Track Ballast', gradeSize: '40mm', quantityProducedMt: parseFloat(output40mm) || 0, outputPercentage: yieldPct > 0 ? ((parseFloat(output40mm) || 0) / rawConsumed) * 100 : 0 },
      { materialId: '80000000-0000-0000-0000-000000000007', materialName: 'Stone Dust', gradeSize: 'Dust', quantityProducedMt: parseFloat(outputDust) || 0, outputPercentage: yieldPct > 0 ? ((parseFloat(outputDust) || 0) / rawConsumed) * 100 : 0 }
    ].filter((o) => o.quantityProducedMt > 0);

    setSaving(true);
    try {
      const res = await apiClient.post<ProductionRunDto>('inventory/production', {
        runDate,
        shift,
        crusherUnit,
        machineHours: parseFloat(machineHours) || 8.0,
        electricityKwh: parseFloat(electricityKwh) || 0,
        rawMaterialId: '80000000-0000-0000-0000-000000000001',
        rawMaterialConsumedMt: rawConsumed,
        totalFinishedGoodsMt: totalFinishedGoods,
        processLossMt,
        yieldPercentage: yieldPct,
        abnormalYieldFlag: isAbnormalYield,
        outputs
      });
      setProductionRuns((prev) => [res, ...prev]);
      setShowModal(false);
      setStatusMsg({
        type: 'success',
        text: `Production run ${res.runNumber || 'PROD'} logged successfully. Yield: ${yieldPct.toFixed(2)}%`
      });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record production run';
      setFormError(msg);
    } finally {
      setSaving(false);
    }
  };

  const filteredRuns = productionRuns.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.runNumber.toLowerCase().includes(q) ||
      r.crusherUnit.toLowerCase().includes(q) ||
      r.shift.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-qbgray-border">
        <div>
          <h1 className="text-xl font-bold text-charcoal-900 flex items-center gap-2">
            <Factory className="w-5 h-5 text-gold-dark" />
            Crushing Plant Production & Yield Engine
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Shift Run Logs • Multi-grade Output Sieve • Process Loss & Yield Calculation • Abnormal Yield Detection
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
          onClick={() => setShowModal(true)}
        >
          Log Production Shift
        </Button>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-md text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          {statusMsg.text}
        </div>
      )}

      {/* Production Register */}
      <Card
        title="Crushing Production Shift Register"
        subtitle="Chronological shift yields, raw boulder consumption, and electrical efficiency"
        actions={
          <div className="flex items-center gap-3">
            <div className="w-64">
              <Input
                placeholder="Search run ref, crusher, shift..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                prefix={<Search className="w-3.5 h-3.5 text-gray-400" />}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={fetchProductionRuns}
              loading={loading}
            >
              Refresh
            </Button>
          </div>
        }
      >
        <DataTable
          data={filteredRuns}
          keyExtractor={(r) => r.id}
          columns={[
            {
              header: 'Run Ref',
              accessor: (r) => (
                <div>
                  <span className="font-mono font-bold text-xs text-navy-800">{r.runNumber}</span>
                  <p className="text-[10px] text-gray-400">{r.runDate}</p>
                </div>
              )
            },
            {
              header: 'Shift & Unit',
              accessor: (r) => (
                <div>
                  <span className="font-semibold text-xs text-navy-900">{r.crusherUnit}</span>
                  <p className="text-[10px] text-gray-500">
                    {r.shift} Shift • {r.machineHours} hrs
                  </p>
                </div>
              )
            },
            {
              header: 'Boulder Consumed',
              align: 'right',
              accessor: (r) => (
                <span className="font-mono text-xs text-gray-700 font-tabular">
                  {Number(r.rawMaterialConsumedMt).toFixed(2)} MT
                </span>
              )
            },
            {
              header: 'Finished Output',
              align: 'right',
              accessor: (r) => (
                <span className="font-mono text-xs font-bold text-navy-900 font-tabular">
                  {Number(r.totalFinishedGoodsMt).toFixed(2)} MT
                </span>
              )
            },
            {
              header: 'Process Loss',
              align: 'right',
              accessor: (r) => (
                <span className="font-mono text-xs text-gray-500 font-tabular">
                  {Number(r.processLossMt).toFixed(2)} MT
                </span>
              )
            },
            {
              header: 'Yield %',
              align: 'right',
              accessor: (r) => (
                <span
                  className={`font-mono text-xs font-bold font-tabular ${
                    r.abnormalYieldFlag ? 'text-red-600' : 'text-green-700'
                  }`}
                >
                  {Number(r.yieldPercentage).toFixed(2)}%
                </span>
              )
            },
            {
              header: 'Yield Status',
              align: 'center',
              accessor: (r) => (
                <Badge variant={r.abnormalYieldFlag ? 'danger' : 'success'}>
                  {r.abnormalYieldFlag ? 'Abnormal Yield' : 'Normal Yield'}
                </Badge>
              )
            }
          ]}
        />
      </Card>

      {/* Modal: Log Production Shift */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Log Crushing Production Shift Run"
        maxWidth="xl"
      >
        <form onSubmit={handleSaveProduction} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded text-xs">
              {formError}
            </div>
          )}

          {/* Plant & Shift Setup */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Input
                label="Run Date *"
                type="date"
                required
                value={runDate}
                onChange={(e) => setRunDate(e.target.value)}
              />
            </div>

            <div>
              <Select
                label="Shift *"
                value={shift}
                onChange={(e) => setShift(e.target.value as 'Day' | 'Night')}
                options={[
                  { label: 'Day Shift (06:00 - 18:00)', value: 'Day' },
                  { label: 'Night Shift (18:00 - 06:00)', value: 'Night' }
                ]}
              />
            </div>

            <div>
              <Select
                label="Crusher Unit *"
                value={crusherUnit}
                onChange={(e) => setCrusherUnit(e.target.value)}
                options={[
                  { label: 'Crushing Plant Line 1 (Primary Jaw + Cone)', value: 'Crushing Plant Line 1' },
                  { label: 'Crushing Plant Line 2 (VSI M-Sand)', value: 'Crushing Plant Line 2' }
                ]}
              />
            </div>

            <div>
              <Input
                label="Operating Hours (hrs)"
                type="number"
                step="0.5"
                value={machineHours}
                onChange={(e) => setMachineHours(e.target.value)}
                prefix={<Clock className="w-3.5 h-3.5 text-gray-400" />}
              />
            </div>

            <div>
              <Input
                label="Electricity Consumed (kWh)"
                type="number"
                value={electricityKwh}
                onChange={(e) => setElectricityKwh(e.target.value)}
                prefix={<Zap className="w-3.5 h-3.5 text-gray-400" />}
              />
            </div>

            <div>
              <Input
                label="Raw Boulder Feed (MT) *"
                type="number"
                step="0.01"
                required
                value={rawBoulderConsumedMt}
                onChange={(e) => setRawBoulderConsumedMt(e.target.value)}
                prefix={<Gauge className="w-3.5 h-3.5 text-qbblue" />}
              />
            </div>
          </div>

          {/* Output Grades */}
          <div className="p-4 bg-gray-50 rounded-lg border border-qbgray-border space-y-3">
            <h4 className="text-xs font-bold text-navy-800 uppercase tracking-wide">
              Produced Output Grades by Sieve Size (MT)
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <Input
                  label="20mm Aggregate"
                  type="number"
                  step="0.01"
                  value={output20mm}
                  onChange={(e) => setOutput20mm(e.target.value)}
                />
              </div>

              <div>
                <Input
                  label="10mm Chips"
                  type="number"
                  step="0.01"
                  value={output10mm}
                  onChange={(e) => setOutput10mm(e.target.value)}
                />
              </div>

              <div>
                <Input
                  label="M-Sand (Zone II)"
                  type="number"
                  step="0.01"
                  value={outputMsand}
                  onChange={(e) => setOutputMsand(e.target.value)}
                />
              </div>

              <div>
                <Input
                  label="40mm Ballast"
                  type="number"
                  step="0.01"
                  value={output40mm}
                  onChange={(e) => setOutput40mm(e.target.value)}
                />
              </div>

              <div>
                <Input
                  label="Stone Dust"
                  type="number"
                  step="0.01"
                  value={outputDust}
                  onChange={(e) => setOutputDust(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Real-time Yield Summary */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-amber-50/70 border border-gold/40 rounded-lg text-xs shadow-sm">
            <div>
              <span className="text-gray-500 font-medium">Total Finished Output:</span>
              <p className="font-mono font-bold text-charcoal-900 text-sm mt-0.5 font-tabular">
                {totalFinishedGoods.toFixed(2)} MT
              </p>
            </div>

            <div>
              <span className="text-gray-500 font-medium">Process Loss:</span>
              <p className="font-mono font-bold text-gray-700 text-sm mt-0.5 font-tabular">
                {processLossMt.toFixed(2)} MT
              </p>
            </div>

            <div>
              <span className="text-gray-500 font-medium">Calculated Yield:</span>
              <div className="flex items-center gap-2 mt-0.5">
                <p
                  className={`font-mono font-bold text-sm font-tabular ${
                    isAbnormalYield ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {yieldPct.toFixed(2)}%
                </p>
                {isAbnormalYield && (
                  <Badge variant="danger">Abnormal (&lt;88% or &gt;98%)</Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-qbgray-border">
            <Button variant="outline" type="button" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={saving}>
              Record Production Run
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default ProductionView;
