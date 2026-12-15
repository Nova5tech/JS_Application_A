import React, { useState } from 'react';
import { Modal, Button, Input, Select, SearchableSelect, SearchableSelectOption } from '../../../components/ui';
import {
  ItemMasterDto,
  EquipmentAssetDto,
  FuelTankBalanceDto,
  ItemClassification,
  ItemCriticality
} from '@quarrybooks/shared';
import { apiClient } from '../../../services/api/client';

// --- 1. NEW ITEM MODAL ---
export interface NewItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  companyId: string;
}

export const NewItemModal: React.FC<NewItemModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  companyId
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemClassification>(ItemClassification.CRUSHER_SPARE);
  const [uom, setUom] = useState('PIECE');
  const [rate, setRate] = useState('1500');
  const [minStock, setMinStock] = useState('2');
  const [reorderPoint, setReorderPoint] = useState('5');
  const [location, setLocation] = useState('Central Warehouse');
  const [criticality, setCriticality] = useState<ItemCriticality>(ItemCriticality.VITAL);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post('procurement/items', {
        companyId,
        itemCode: code,
        name,
        category,
        baseUom: uom,
        purchaseRate: parseFloat(rate) || 0,
        minStock: parseFloat(minStock) || 0,
        reorderPoint: parseFloat(reorderPoint) || 0,
        storageLocation: location,
        criticality
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Material Item">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {error && (
          <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded text-xs">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">Item Code *</label>
            <input
              type="text"
              required
              placeholder="e.g. CR-JAW-PLATE-01"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              className="w-full border border-gray-300 rounded p-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Classification *</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as ItemClassification)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white"
            >
              <option value={ItemClassification.RAW_MATERIAL}>Raw Material</option>
              <option value={ItemClassification.FINISHED_GOODS}>Finished Aggregate</option>
              <option value={ItemClassification.CRUSHER_SPARE}>Crusher Spare</option>
              <option value={ItemClassification.CONVEYOR_SPARE}>Conveyor Spare</option>
              <option value={ItemClassification.FUEL_LUBRICANT}>Fuel & Lubricant</option>
              <option value={ItemClassification.ELECTRICAL_MECHANICAL}>Electrical & Mech</option>
              <option value={ItemClassification.WORKSHOP_STORES}>Workshop Stores</option>
            </select>
          </div>

          <div className="col-span-2">
            <label className="font-semibold text-gray-700 block mb-1">Item Description / Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Stationary Jaw Plate (Manganese Steel 18% Mn)"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Base UOM *</label>
            <select
              value={uom}
              onChange={e => setUom(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white"
            >
              <option value="MT">Metric Tonnes (MT)</option>
              <option value="PIECE">Piece / Set</option>
              <option value="LITRES">Litres</option>
              <option value="METRE">Metre</option>
              <option value="NOS">Numbers</option>
              <option value="BARREL">210L Barrel</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Standard Purchase Rate (₹) *</label>
            <input
              type="number"
              required
              value={rate}
              onChange={e => setRate(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Minimum Buffer Stock</label>
            <input
              type="number"
              value={minStock}
              onChange={e => setMinStock(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Reorder Point</label>
            <input
              type="number"
              value={reorderPoint}
              onChange={e => setReorderPoint(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs font-bold text-gold-700"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Storage Location Bay</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Criticality</label>
            <select
              value={criticality}
              onChange={e => setCriticality(e.target.value as ItemCriticality)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white"
            >
              <option value={ItemCriticality.VITAL}>Vital (Crusher Shutdown Risk)</option>
              <option value={ItemCriticality.ESSENTIAL}>Essential (Reduced Capacity)</option>
              <option value={ItemCriticality.DESIRABLE}>Desirable (Routine Stores)</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={submitting} className="bg-gold-500 font-bold text-charcoal-950">
            {submitting ? 'Creating...' : 'Create Item'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// --- 2. NEW REQUISITION MODAL ---
export interface NewRequisitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  items: ItemMasterDto[];
  companyId: string;
  defaultItemId?: string;
}

export const NewRequisitionModal: React.FC<NewRequisitionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  items,
  companyId,
  defaultItemId
}) => {
  const [dept, setDept] = useState('Crushing Operations');
  const [costCenter, setCostCenter] = useState('Primary Crushing');
  const [reqDate, setReqDate] = useState(new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0]);
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY'>('HIGH');
  const [justification, setJustification] = useState('Critical wear replacement to maintain target throughput');
  const [itemId, setItemId] = useState(defaultItemId || (items[0]?.id || ''));
  const [qty, setQty] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (defaultItemId) setItemId(defaultItemId);
  }, [defaultItemId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post('procurement/requisitions', {
        companyId,
        department: dept,
        costCenter,
        requiredDate: reqDate,
        priority,
        justification,
        items: [{ itemId, requiredQuantity: parseFloat(qty) || 1 }]
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit indent');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Material Requisition (Indent)">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {error && (
          <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded text-xs">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">Department *</label>
            <select
              value={dept}
              onChange={e => setDept(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white"
            >
              <option value="Crushing Operations">Crushing Operations</option>
              <option value="Quarry Mining & Extraction">Quarry Mining & Extraction</option>
              <option value="Electrical & Substation">Electrical & Substation</option>
              <option value="Workshop & Heavy Mobile Equipment">Workshop & Fleet</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Cost Center *</label>
            <input
              type="text"
              value={costCenter}
              onChange={e => setCostCenter(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Required By Date *</label>
            <input
              type="date"
              required
              value={reqDate}
              onChange={e => setReqDate(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Urgency Priority *</label>
            <select
              value={priority}
              onChange={e => setPriority(e.target.value as any)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white font-bold"
            >
              <option value="EMERGENCY">Emergency (Plant Stoppage)</option>
              <option value="HIGH">High (Within 3 Days)</option>
              <option value="MEDIUM">Medium (Routine Stores)</option>
              <option value="LOW">Low (Replenishment)</option>
            </select>
          </div>

          <div className="col-span-2">
            <SearchableSelect
              label="Material Item"
              required
              value={itemId}
              onChange={(val) => setItemId(val)}
              options={items.map((i) => ({
                value: i.id,
                label: `${i.itemCode} — ${i.name}`,
                sublabel: `Location: ${i.storageLocation || 'Store'} • Criticality: ${i.criticality || 'STANDARD'}`,
                badge: `${i.currentStock} ${i.baseUom}`
              }))}
              placeholder="Search or select material item..."
              searchPlaceholder="Search by item code, description, location..."
              emptyMessage="No material items found in catalog."
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Required Quantity *</label>
            <input
              type="number"
              min="0.1"
              step="any"
              required
              value={qty}
              onChange={e => setQty(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs font-mono font-bold"
            />
          </div>

          <div className="col-span-2">
            <label className="font-semibold text-gray-700 block mb-1">Operational Justification *</label>
            <textarea
              rows={2}
              required
              value={justification}
              onChange={e => setJustification(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={submitting} className="bg-gold-500 font-bold text-charcoal-950">
            {submitting ? 'Submitting...' : 'Submit Requisition'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// --- 3. DIESEL DISPENSE MODAL ---
export interface DieselDispenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  fuelTanks: FuelTankBalanceDto[];
  equipment: EquipmentAssetDto[];
  companyId: string;
}

export const DieselDispenseModal: React.FC<DieselDispenseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  fuelTanks,
  equipment,
  companyId
}) => {
  const [tankId, setTankId] = useState(fuelTanks[0]?.id || 'tank-01');
  const [targetType, setTargetType] = useState<'EQUIPMENT' | 'VEHICLE'>('EQUIPMENT');
  const [equipmentId, setEquipmentId] = useState(equipment[0]?.id || '');
  const [vehicleNo, setVehicleNo] = useState('AP05TC1948');
  const [operator, setOperator] = useState('Operator N. Appa Rao');
  const [qty, setQty] = useState('200');
  const [hourMeter, setHourMeter] = useState('4820');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post('procurement/fuel/dispense', {
        companyId,
        tankId,
        dispenserNozzle: 'Nozzle #1 (High-Flow)',
        equipmentId: targetType === 'EQUIPMENT' ? equipmentId : undefined,
        vehicleNumber: targetType === 'VEHICLE' ? vehicleNo : undefined,
        driverOrOperator: operator,
        quantityLitres: parseFloat(qty) || 0,
        hourMeterReading: targetType === 'EQUIPMENT' ? parseFloat(hourMeter) : undefined,
        odometerReading: targetType === 'VEHICLE' ? parseFloat(hourMeter) : undefined
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to record dispense');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Issue Diesel to Machine / Tipper">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {error && (
          <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded text-xs">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">Source Storage Tank *</label>
            <select
              value={tankId}
              onChange={e => setTankId(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white"
            >
              {fuelTanks.map(t => (
                <option key={t.id} value={t.id}>
                  {t.tankName} ({t.currentStockLitres.toLocaleString()} L available)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Target Asset Type *</label>
            <select
              value={targetType}
              onChange={e => setTargetType(e.target.value as any)}
              className="w-full border border-gray-300 rounded p-2 text-xs bg-white font-bold"
            >
              <option value="EQUIPMENT">Crusher / DG Set / Loader</option>
              <option value="VEHICLE">Quarry Tipper Truck</option>
            </select>
          </div>

          {targetType === 'EQUIPMENT' ? (
            <div className="col-span-2">
              <SearchableSelect
                label="Plant Machine Asset"
                required
                value={equipmentId}
                onChange={(val) => setEquipmentId(val)}
                options={equipment.map((eq) => ({
                  value: eq.id,
                  label: `${eq.assetCode} — ${eq.name}`,
                  sublabel: `Location: ${eq.location} • Model: ${eq.modelNumber}`,
                  badge: eq.category || 'ASSET'
                }))}
                placeholder="Search or select machine asset..."
                searchPlaceholder="Search machine code, name, location..."
                emptyMessage="No equipment assets found."
              />
            </div>
          ) : (
            <div className="col-span-2">
              <label className="font-semibold text-gray-700 block mb-1">Tipper Vehicle Registration *</label>
              <input
                type="text"
                required
                value={vehicleNo}
                onChange={e => setVehicleNo(e.target.value.toUpperCase())}
                className="w-full border border-gray-300 rounded p-2 text-xs font-mono font-bold"
              />
            </div>
          )}

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Fuel Quantity (Litres) *</label>
            <input
              type="number"
              required
              value={qty}
              onChange={e => setQty(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs font-mono font-bold text-emerald-700"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Current Hour / Odometer Meter *</label>
            <input
              type="number"
              required
              value={hourMeter}
              onChange={e => setHourMeter(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs font-mono"
            />
          </div>

          <div className="col-span-2">
            <label className="font-semibold text-gray-700 block mb-1">Driver / Machine Operator Signature *</label>
            <input
              type="text"
              required
              value={operator}
              onChange={e => setOperator(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700 font-bold text-white">
            {submitting ? 'Dispensing...' : 'Record Dispense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
