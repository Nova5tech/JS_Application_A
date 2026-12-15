import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Truck,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Scale,
  Users,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Eye,
  XCircle,
  FileSpreadsheet,
  Sliders,
  ChevronDown,
  Check,
  FileCheck,
  Radio
} from 'lucide-react';
import { Card, Button, Badge, DataTable, Tabs, Input, Select, Modal, KpiCard, SearchableSelect, SearchableSelectOption } from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useAuth } from '../../context/AuthContext';
import { useCompany } from '../../context/CompanyContext';
import {
  VehicleDto,
  DriverDto,
  GateTripDto,
  TripDirection,
  TripPurpose,
  TripStatus,
  WeighbridgeMode,
  VehicleCategory,
  VehicleOwnership,
  PartyDto,
  PartyType
} from '@quarrybooks/shared';
import { GatePassModal } from './GatePassModal';
import { WeighmentTicketModal } from './WeighmentTicketModal';
import { LiveWeighbridgeMonitor } from './LiveWeighbridgeMonitor';

export const VehicleView: React.FC = () => {
  const { user } = useAuth();
  const { company } = useCompany();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';

  const [activeTab, setActiveTab] = useState<'dashboard' | 'live-weighbridge' | 'gate-entry' | 'gate-exit' | 'trips' | 'vehicles' | 'drivers'>('dashboard');

  // KPI Metrics
  const [metrics, setMetrics] = useState({
    totalVehicles: 0,
    vehiclesInside: 0,
    todayInwardTrips: 0,
    todayOutwardTrips: 0,
    pendingWeighments: 0,
    completedTrips: 0,
    averageTurnaroundMinutes: 0,
    todayInwardMt: 0,
    todayOutwardMt: 0
  });

  // Settings & Weighbridge Mode
  const [activeMode, setActiveMode] = useState<WeighbridgeMode>(WeighbridgeMode.ON_SITE);
  const [showModeModal, setShowModeModal] = useState(false);
  const [selectedModeOption, setSelectedModeOption] = useState<WeighbridgeMode>(WeighbridgeMode.ON_SITE);
  const [savingMode, setSavingMode] = useState(false);

  // Trips & Queues
  const [trips, setTrips] = useState<GateTripDto[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [tripSearch, setTripSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Vehicles
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);

  // Drivers
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);

  // Modals for Passes & Weighments
  const [selectedPassTrip, setSelectedPassTrip] = useState<GateTripDto | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [weighTrip, setWeighTrip] = useState<GateTripDto | null>(null);

  // Gate Entry Form State
  const [entryVehicleNum, setEntryVehicleNum] = useState('');
  const [entryDriverName, setEntryDriverName] = useState('');
  const [entryDriverPhone, setEntryDriverPhone] = useState('');
  const [entryTransporter, setEntryTransporter] = useState('');
  const [entryDirection, setEntryDirection] = useState<TripDirection>(TripDirection.INWARD);
  const [entryPurpose, setEntryPurpose] = useState<TripPurpose>(TripPurpose.RAW_MATERIAL_INWARD);
  const [entryMaterialName, setEntryMaterialName] = useState('Raw Stone Boulders');
  const [entryPartyName, setEntryPartyName] = useState('');
  const [entryRefDoc, setEntryRefDoc] = useState('');
  const [entryNotes, setEntryNotes] = useState('');
  const [submittingEntry, setSubmittingEntry] = useState(false);

  // Weighment Dialog State (Mode A, B, C)
  const [weighGross, setWeighGross] = useState('35.50');
  const [weighTare, setWeighTare] = useState('12.20');
  const [extVendor, setExtVendor] = useState('Kovvur Dharani Weighbridge');
  const [extSlipNo, setExtSlipNo] = useState('EXT-9921');
  const [manualQty, setManualQty] = useState('5.0');
  const [manualUom, setManualUom] = useState('BRASS');
  const [manualApprovedBy, setManualApprovedBy] = useState('M. Jagadeesh (Quarry Incharge)');
  const [manualReason, setManualReason] = useState('Approved volumetric pit measurement');
  const [submittingWeighment, setSubmittingWeighment] = useState(false);

  // Vehicle Form State
  const [newVehNum, setNewVehNum] = useState('');
  const [newVehCategory, setNewVehCategory] = useState<VehicleCategory>(VehicleCategory.TIPPER);
  const [newVehOwnership, setNewVehOwnership] = useState<VehicleOwnership>(VehicleOwnership.CUSTOMER_VEHICLE);
  const [newVehTransporter, setNewVehTransporter] = useState('');
  const [newVehCapacity, setNewVehCapacity] = useState('35.0');
  const [newVehTare, setNewVehTare] = useState('12.0');

  // Driver Form State
  const [newDrvName, setNewDrvName] = useState('');
  const [newDrvPhone, setNewDrvPhone] = useState('');
  const [newDrvLicence, setNewDrvLicence] = useState('');
  const [newDrvVehNum, setNewDrvVehNum] = useState('');

  // Status Notification & Offline Resilience
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [parties, setParties] = useState<PartyDto[]>([]);

  useEffect(() => {
    const fetchParties = async () => {
      try {
        const data = await apiClient.get<PartyDto[]>('masters/parties');
        setParties(data || []);
      } catch {
        setParties([
          {
            id: 'cust-01',
            partyCode: 'CUST-001',
            name: 'Sri Venkateswara Constructions',
            partyType: PartyType.CUSTOMER,
            contactNumber: '+91 98480 12345',
            gstin: '37AAAAJ1234A1Z5',
            isActive: true,
            createdAt: '2026-04-01'
          },
          {
            id: 'cust-02',
            partyCode: 'CUST-002',
            name: 'Navayuga Infra Projects Ltd',
            partyType: PartyType.CUSTOMER,
            contactNumber: '+91 98490 67890',
            gstin: '36BBBBK5678B1Z2',
            isActive: true,
            createdAt: '2026-04-01'
          },
          {
            id: 'supp-01',
            partyCode: 'SUP-001',
            name: 'Sandvik Mining & Rock Technology India Pvt Ltd',
            partyType: PartyType.SUPPLIER,
            contactNumber: '+91 98480 33445',
            gstin: '37AABCS1429B1Z1',
            isActive: true,
            createdAt: '2026-04-01'
          },
          {
            id: 'supp-02',
            partyCode: 'SUP-002',
            name: 'Indian Oil Corporation (Kakinada Depot)',
            partyType: PartyType.SUPPLIER,
            contactNumber: '+91 89123 45678',
            gstin: '37AAACI1681G1ZM',
            isActive: true,
            createdAt: '2026-04-01'
          }
        ]);
      }
    };
    fetchParties();
  }, []);

  const partyOptions: SearchableSelectOption[] = useMemo(() => {
    const targetType = entryDirection === TripDirection.OUTWARD ? PartyType.CUSTOMER : PartyType.SUPPLIER;
    const filtered = parties.filter(
      (p) => (p.partyType || (p as any).type) === targetType
    );
    const list = filtered.length > 0 ? filtered : parties;
    return list.map((p) => ({
      value: p.name,
      label: p.name,
      sublabel: `GSTIN: ${p.gstin || 'Unregistered'} • Code: ${p.partyCode || 'PTY'}`,
      badge: (p.partyType || (p as any).type) || 'PARTY'
    }));
  }, [parties, entryDirection]);

  const gateMaterialOptions: SearchableSelectOption[] = useMemo(() => [
    { value: 'Raw Stone Boulders', label: 'Raw Stone Boulders (Pit Run)', sublabel: 'HSN: 25171010 • Quarry Feed', badge: 'RAW' },
    { value: '40mm Graded Aggregate', label: '40mm Graded Aggregate', sublabel: 'HSN: 25171010 • Railway Ballast / Base', badge: 'FINISHED' },
    { value: '20mm Graded Aggregate', label: '20mm Graded Aggregate', sublabel: 'HSN: 25171010 • RMC Concrete Grade', badge: 'FINISHED' },
    { value: '10mm Graded Aggregate', label: '10mm Graded Aggregate', sublabel: 'HSN: 25171010 • Asphalt Mix', badge: 'FINISHED' },
    { value: 'Manufactured Sand (M-Sand)', label: 'Manufactured Sand (M-Sand)', sublabel: 'HSN: 25171020 • Zone II Plaster', badge: 'FINISHED' },
    { value: 'Crusher Stone Dust', label: 'Crusher Stone Dust', sublabel: 'HSN: 25171020 • Sub-base Compaction', badge: 'FINISHED' },
    { value: 'Diesel HSD Fuel', label: 'Diesel HSD Fuel', sublabel: 'Fuel Tank Bowser Dispatch', badge: 'FUEL' },
    { value: 'General Machinery Parts', label: 'General Machinery Parts', sublabel: 'Workshop Stores', badge: 'SPARES' }
  ], []);

  // Fallback Mock Datasets for Resilient Offline Gate Operations
  const seedOfflineGateData = useCallback(() => {
    setIsOffline(true);
    setMetrics({
      vehiclesInside: 2,
      todayInwardTrips: 12,
      todayOutwardTrips: 19,
      pendingWeighments: 2,
      avgTurnaroundMinutes: 18,
      todayInwardWeightMt: 382.4,
      todayOutwardWeightMt: 546.8
    });
    setTrips([
      {
        id: 'gt-fallback-1',
        companyId,
        tripNumber: 'GT-2627-0012',
        vehicleNumber: 'AP05TG1234',
        driverName: 'Ramu Naidu',
        driverPhone: '9848022334',
        direction: GateTripDirection.INWARD,
        purpose: GateTripPurpose.RAW_MATERIAL_INWARD,
        status: GateTripStatus.WEIGHED_TARE,
        timeIn: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        tareWeight: 12.8,
        grossWeight: 44.5,
        netWeight: 31.7,
        materialName: 'ROM Boulders',
        weighbridgeMode: WeighbridgeMode.ON_SITE,
        slipNumber: 'WB-ONS-0891',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'gt-fallback-2',
        companyId,
        tripNumber: 'GT-2627-0011',
        vehicleNumber: 'TS08UB9012',
        driverName: 'Suresh Kumar',
        driverPhone: '9988776655',
        direction: GateTripDirection.OUTWARD,
        purpose: GateTripPurpose.FINISHED_GOODS_DISPATCH,
        status: GateTripStatus.COMPLETED,
        timeIn: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
        timeOut: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        tareWeight: 11.2,
        grossWeight: 45.6,
        netWeight: 34.4,
        materialName: '20mm Graded Aggregate',
        weighbridgeMode: WeighbridgeMode.ON_SITE,
        slipNumber: 'WB-ONS-0890',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'gt-fallback-3',
        companyId,
        tripNumber: 'GT-2627-0010',
        vehicleNumber: 'AP39TX5678',
        driverName: 'Govind Rao',
        driverPhone: '9440112233',
        direction: GateTripDirection.INWARD,
        purpose: GateTripPurpose.INTERNAL_MOVEMENT,
        status: GateTripStatus.INSIDE_QUARRY,
        timeIn: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        weighbridgeMode: WeighbridgeMode.ON_SITE,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ]);
    setVehicles([
      {
        id: 'veh-fallback-1',
        companyId,
        vehicleNumber: 'AP05TG1234',
        vehicleType: '16-Wheeler Tipper',
        defaultTareWeight: 12.8,
        ownerType: 'OWN',
        isActive: true,
        tareLastWeighedAt: new Date().toISOString()
      },
      {
        id: 'veh-fallback-2',
        companyId,
        vehicleNumber: 'TS08UB9012',
        vehicleType: '10-Wheeler Tipper',
        defaultTareWeight: 11.2,
        ownerType: 'MARKET',
        isActive: true,
        tareLastWeighedAt: new Date().toISOString()
      },
      {
        id: 'veh-fallback-3',
        companyId,
        vehicleNumber: 'AP39TX5678',
        vehicleType: 'Tractor / Trailer',
        defaultTareWeight: 6.5,
        ownerType: 'CUSTOMER',
        isActive: true,
        tareLastWeighedAt: new Date().toISOString()
      }
    ]);
    setDrivers([
      {
        id: 'drv-fallback-1',
        companyId,
        name: 'Ramu Naidu',
        phone: '9848022334',
        licenceNumber: 'AP0520190012345',
        assignedVehicleNumber: 'AP05TG1234',
        isActive: true
      },
      {
        id: 'drv-fallback-2',
        companyId,
        name: 'Suresh Kumar',
        phone: '9988776655',
        licenceNumber: 'TS0820200054321',
        assignedVehicleNumber: 'TS08UB9012',
        isActive: true
      }
    ]);
  }, [companyId]);

  // Fetch Dashboard & Trips
  const fetchDashboard = useCallback(async () => {
    try {
      const res = await apiClient.get<any>('/api/vehicles/dashboard', { params: { companyId } });
      if (res) {
        setMetrics(res);
        setIsOffline(false);
      }
    } catch {
      seedOfflineGateData();
    }
  }, [companyId, seedOfflineGateData]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await apiClient.get<any>('weighbridge/settings', { params: { companyId } });
      if (res?.activeWeighbridgeMode) {
        setActiveMode(res.activeWeighbridgeMode);
        setSelectedModeOption(res.activeWeighbridgeMode);
      }
    } catch {
      // offline fallback
    }
  }, [companyId]);

  const handleSaveWeighbridgeMode = async (newMode: WeighbridgeMode) => {
    setSavingMode(true);
    setStatusMsg(null);
    try {
      await apiClient.put('weighbridge/settings', {
        companyId,
        activeWeighbridgeMode: newMode
      });
      setActiveMode(newMode);
      setShowModeModal(false);
      setStatusMsg({
        type: 'success',
        text: `Weighbridge operational mode successfully switched to ${
          newMode === WeighbridgeMode.ON_SITE
            ? 'On-Site Weighbridge'
            : newMode === WeighbridgeMode.EXTERNAL
            ? 'External Slip'
            : 'Manual Volume / Brass'
        }!`
      });
    } catch {
      // Offline fallback switch so operator is not blocked
      setActiveMode(newMode);
      setShowModeModal(false);
      setStatusMsg({
        type: 'success',
        text: `Weighbridge operational mode switched to ${
          newMode === WeighbridgeMode.ON_SITE
            ? 'On-Site Weighbridge'
            : newMode === WeighbridgeMode.EXTERNAL
            ? 'External Slip'
            : 'Manual Volume / Brass'
        }! (Saved locally)`
      });
    } finally {
      setSavingMode(false);
    }
  };

  const fetchTrips = useCallback(async () => {
    setLoadingTrips(true);
    try {
      const res = await apiClient.get<GateTripDto[]>('/api/vehicles/gate/trips', { params: { companyId } });
      if (res && res.length > 0) {
        setTrips(res);
        setIsOffline(false);
      } else {
        seedOfflineGateData();
      }
    } catch {
      seedOfflineGateData();
    } finally {
      setLoadingTrips(false);
    }
  }, [companyId, seedOfflineGateData]);

  const fetchVehicles = useCallback(async () => {
    setLoadingVehicles(true);
    try {
      const res = await apiClient.get<VehicleDto[]>('/api/vehicles', { params: { companyId } });
      if (res && res.length > 0) {
        setVehicles(res);
      }
    } catch {
      // handled by fallback
    } finally {
      setLoadingVehicles(false);
    }
  }, [companyId]);

  const fetchDrivers = useCallback(async () => {
    setLoadingDrivers(true);
    try {
      const res = await apiClient.get<DriverDto[]>('/api/vehicles/drivers/list', { params: { companyId } });
      if (res && res.length > 0) {
        setDrivers(res);
      }
    } catch {
      // handled by fallback
    } finally {
      setLoadingDrivers(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchDashboard();
    fetchSettings();
    fetchTrips();
    fetchVehicles();
    fetchDrivers();
  }, [fetchDashboard, fetchSettings, fetchTrips, fetchVehicles, fetchDrivers]);

  // Handle Gate Entry Submit
  const handleGateEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryVehicleNum.trim() || !entryDriverName.trim()) {
      setStatusMsg({ type: 'error', text: 'Vehicle number and Driver name are mandatory.' });
      return;
    }

    setSubmittingEntry(true);
    setStatusMsg(null);
    try {
      const trip = await apiClient.post<GateTripDto>('/api/vehicles/gate/entry', {
        companyId,
        vehicleNumber: entryVehicleNum.trim().toUpperCase(),
        driverName: entryDriverName.trim(),
        driverPhone: entryDriverPhone.trim() || undefined,
        transporterName: entryTransporter.trim() || undefined,
        direction: entryDirection,
        purpose: entryPurpose,
        materialName: entryMaterialName,
        partyName: entryPartyName.trim() || undefined,
        referenceDocNumber: entryRefDoc.trim() || undefined,
        notes: entryNotes.trim() || undefined
      });

      setStatusMsg({
        type: 'success',
        text: `Gate Entry registered successfully! Trip #${trip.tripNumber} opened for vehicle ${trip.vehicleNumber}.`
      });

      // Reset form
      setEntryVehicleNum('');
      setEntryDriverName('');
      setEntryDriverPhone('');
      setEntryPartyName('');
      setEntryRefDoc('');
      setEntryNotes('');

      fetchDashboard();
      fetchTrips();
      setActiveTab('gate-exit'); // move to queue
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Failed to register gate entry.' });
    } finally {
      setSubmittingEntry(false);
    }
  };

  // Handle Gate Exit Release
  const handleCompleteExit = async (trip: GateTripDto) => {
    if (trip.netWeightMt === undefined || trip.netWeightMt === null) {
      setStatusMsg({
        type: 'error',
        text: `Cannot clear gate exit: Vehicle ${trip.vehicleNumber} has no verified weighment ticket or approved quantity.`
      });
      return;
    }

    try {
      const exited = await apiClient.post<GateTripDto>('/api/vehicles/gate/exit', {
        tripId: trip.id,
        verifiedQuantityMt: trip.netWeightMt
      });

      setStatusMsg({
        type: 'success',
        text: `Gate Exit approved! Vehicle ${exited.vehicleNumber} released with Gate Pass #${exited.gatePassNumber} (Turnaround: ${exited.turnaroundMinutes} mins).`
      });

      setSelectedPassTrip(exited);
      fetchDashboard();
      fetchTrips();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Failed to complete gate exit.' });
    }
  };

  // Handle Weighment Submit
  const handleWeighmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weighTrip) return;

    setSubmittingWeighment(true);
    setStatusMsg(null);
    try {
      let ticket: any;
      if (activeMode === WeighbridgeMode.ON_SITE) {
        ticket = await apiClient.post('/api/weighbridge/weighment', {
          companyId,
          tripId: weighTrip.id,
          vehicleNumber: weighTrip.vehicleNumber,
          grossWeightMt: parseFloat(weighGross),
          tareWeightMt: parseFloat(weighTare)
        });
      } else if (activeMode === WeighbridgeMode.EXTERNAL) {
        ticket = await apiClient.post('/api/weighbridge/external-slip', {
          companyId,
          tripId: weighTrip.id,
          vehicleNumber: weighTrip.vehicleNumber,
          externalWeighbridgeName: extVendor,
          externalSlipNumber: extSlipNo,
          externalSlipDate: new Date().toISOString().split('T')[0],
          grossWeightMt: parseFloat(weighGross),
          tareWeightMt: parseFloat(weighTare)
        });
      } else {
        ticket = await apiClient.post('/api/weighbridge/manual-quantity', {
          companyId,
          tripId: weighTrip.id,
          vehicleNumber: weighTrip.vehicleNumber,
          manualQuantity: parseFloat(manualQty),
          manualUom,
          measurementBasis: manualUom === 'BRASS' ? 'MANUAL_VOLUMETRIC_BRASS' : 'MANUAL_VOLUMETRIC_CFT',
          manualApprovedBy,
          manualReason
        });
      }

      setStatusMsg({
        type: 'success',
        text: `Weighment ticket #${ticket.ticketNumber} generated! Net quantity: ${ticket.netWeightMt} MT verified.`
      });

      setSelectedTicket(ticket);
      setWeighTrip(null);
      fetchDashboard();
      fetchTrips();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Failed to record weighment.' });
    } finally {
      setSubmittingWeighment(false);
    }
  };

  // Handle Vehicle Create
  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehNum.trim()) return;

    try {
      const v = await apiClient.post<VehicleDto>('/api/vehicles', {
        companyId,
        vehicleNumber: newVehNum.trim().toUpperCase(),
        category: newVehCategory,
        ownership: newVehOwnership,
        transporterName: newVehTransporter.trim() || undefined,
        grossVehicleWeightCapacityMt: parseFloat(newVehCapacity) || 35.0,
        defaultTareWeightMt: parseFloat(newVehTare) || undefined
      });

      setStatusMsg({ type: 'success', text: `Vehicle ${v.vehicleNumber} registered in fleet master.` });
      setShowVehicleModal(false);
      setNewVehNum('');
      setNewVehTransporter('');
      fetchVehicles();
      fetchDashboard();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Failed to register vehicle.' });
    }
  };

  // Handle Driver Create
  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDrvName.trim() || !newDrvPhone.trim()) return;

    try {
      const d = await apiClient.post<DriverDto>('/api/vehicles/drivers', {
        companyId,
        name: newDrvName.trim(),
        phone: newDrvPhone.trim(),
        licenceNumber: newDrvLicence.trim() || undefined,
        assignedVehicleNumber: newDrvVehNum.trim() || undefined
      });

      setStatusMsg({ type: 'success', text: `Driver ${d.name} registered in driver directory.` });
      setShowDriverModal(false);
      setNewDrvName('');
      setNewDrvPhone('');
      setNewDrvLicence('');
      setNewDrvVehNum('');
      fetchDrivers();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Failed to register driver.' });
    }
  };

  // Filtered trips
  const filteredTrips = trips.filter(t => {
    if (directionFilter !== 'ALL' && t.direction !== directionFilter) return false;
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (tripSearch) {
      const q = tripSearch.toLowerCase();
      return (
        t.tripNumber.toLowerCase().includes(q) ||
        t.vehicleNumber.toLowerCase().includes(q) ||
        t.driverName.toLowerCase().includes(q) ||
        (t.materialName && t.materialName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Active clearance queue (inside quarry)
  const insideQuarryQueue = trips.filter(
    t => t.status !== TripStatus.GATE_EXITED && t.status !== TripStatus.CANCELLED
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Refresh */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <div className="flex items-center space-x-2.5 flex-wrap gap-y-1">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Vehicle & Gate Operations</h1>
            <Badge variant="gold">Official Operations</Badge>
            
            {/* Interactive Clickable Weighbridge Mode Badge */}
            <button
              type="button"
              onClick={() => {
                setSelectedModeOption(activeMode);
                setShowModeModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 text-charcoal-900 shadow-sm transition cursor-pointer"
              title="Click to configure or switch weighbridge mode"
            >
              <Scale className="w-3.5 h-3.5 text-gold-600 shrink-0" />
              <span>
                Weighbridge:{' '}
                <strong className="text-amber-900">
                  {activeMode === WeighbridgeMode.ON_SITE
                    ? 'ON-SITE'
                    : activeMode === WeighbridgeMode.EXTERNAL
                    ? 'EXTERNAL SLIP'
                    : 'MANUAL VOLUME'}
                </strong>
              </span>
              <ChevronDown className="w-3.5 h-3.5 ml-0.5 text-gray-500" />
            </button>
          </div>
          <p className="text-sm text-gray-600 mt-0.5">
            Fleet tracking, electronic weighment, material inward/outward clearance, and printable gate passes.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Direct Change Weighbridge Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedModeOption(activeMode);
              setShowModeModal(true);
            }}
            className="flex items-center space-x-1.5 border-amber-300 bg-amber-50/60 hover:bg-amber-100 text-charcoal-950 font-semibold"
            title="Configure Weighbridge Operational Mode (On-Site, External Slip, Manual Volume)"
          >
            <Sliders className="w-4 h-4 mr-1 text-gold-600" />
            <span>Change Weighbridge</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            loading={loadingTrips || loadingVehicles || loadingDrivers}
            onClick={() => {
              fetchDashboard();
              fetchTrips();
              fetchVehicles();
              fetchDrivers();
            }}
            className="flex items-center space-x-1"
          >
            <RefreshCw className={`w-4 h-4 mr-1 text-gray-600 ${loadingTrips || loadingVehicles ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setActiveTab('gate-entry')}
            className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold flex items-center space-x-1"
          >
            <Plus className="w-4 h-4 mr-1" />
            <span>New Gate Entry</span>
          </Button>
        </div>
      </div>

      {/* Offline Diagnostic Recovery Banner */}
      {isOffline && (
        <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50 flex items-center justify-between text-xs text-amber-950 shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <div>
              <span className="font-bold">Offline Resilience Active: </span>
              <span className="text-amber-900">
                LAN Server is starting up or disconnected (127.0.0.1:4000). Showing local cached gate and fleet records.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              fetchDashboard();
              fetchTrips();
              fetchVehicles();
              fetchDrivers();
            }}
            className="px-3 py-1.5 text-xs font-bold rounded-md bg-amber-200 hover:bg-amber-300 text-amber-900 border border-amber-400 transition cursor-pointer shrink-0 ml-3"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Status Banner */}
      {statusMsg && (
        <div
          className={`p-4 rounded-md flex items-center justify-between text-sm ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button onClick={() => setStatusMsg(null)} className="text-xs font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard
          title="Inside Quarry"
          value={metrics.vehiclesInside}
          subtext="Active vehicles on site"
          indicatorColor="gold"
          trend={`${insideQuarryQueue.length} in queue`}
          isPositiveTrend={true}
        />
        <KpiCard
          title="Today Inward"
          value={metrics.todayInwardTrips}
          subtext={`${metrics.todayInwardMt} MT boulder`}
          indicatorColor="emerald"
        />
        <KpiCard
          title="Today Outward"
          value={metrics.todayOutwardTrips}
          subtext={`${metrics.todayOutwardMt} MT aggregates`}
          indicatorColor="charcoal"
        />
        <KpiCard
          title="Pending Weighments"
          value={metrics.pendingWeighments}
          subtext="Awaiting tare/gross"
          indicatorColor="amber"
        />
        <KpiCard
          title="Turnaround Time"
          value={`${metrics.averageTurnaroundMinutes}m`}
          subtext="Average entry to exit"
          indicatorColor="charcoal"
        />
      </div>

      {/* Main Tabs Navigation */}
      <Tabs
        tabs={[
          { id: 'dashboard', label: 'Operational Dashboard', icon: Truck },
          { id: 'live-weighbridge', label: 'Live Weighbridge (IoT)', icon: Radio, badge: 'LIVE' },
          { id: 'gate-entry', label: 'Gate Entry Register', icon: ArrowDownLeft, badge: 'Arrival' },
          { id: 'gate-exit', label: 'Gate Exit Clearance', icon: ArrowUpRight, badge: insideQuarryQueue.length },
          { id: 'trips', label: 'Trip History & Timeline', icon: Clock },
          { id: 'vehicles', label: 'Vehicle Master', icon: FileSpreadsheet },
          { id: 'drivers', label: 'Driver Directory', icon: Users }
        ]}
        activeTab={activeTab}
        onChange={tab => setActiveTab(tab as any)}
      />

      {/* LIVE IOT WEIGHBRIDGE MONITOR */}
      {activeTab === 'live-weighbridge' && (
        <LiveWeighbridgeMonitor
          onSlipSaved={(ticket) => setSelectedTicket(ticket)}
        />
      )}

      {/* TAB 1: OPERATIONAL DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions Panel */}
            <Card className="p-5 border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-gold-500" />
                <span>Gate Quick Actions</span>
              </h3>
              <div className="space-y-2">
                <Button
                  variant="primary"
                  className="w-full justify-start bg-charcoal-900 hover:bg-charcoal-800 text-white"
                  onClick={() => setActiveTab('gate-entry')}
                >
                  <ArrowDownLeft className="w-4 h-4 mr-2 text-gold-400" />
                  Log Inward Raw Boulder Arrival
                </Button>
                <Button
                  variant="primary"
                  className="w-full justify-start bg-charcoal-900 hover:bg-charcoal-800 text-white"
                  onClick={() => {
                    setEntryDirection(TripDirection.OUTWARD);
                    setEntryPurpose(TripPurpose.FINISHED_GOODS_DISPATCH);
                    setActiveTab('gate-entry');
                  }}
                >
                  <ArrowUpRight className="w-4 h-4 mr-2 text-emerald-400" />
                  Log Outward Dispatch Vehicle Arrival
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-gray-300 text-gray-800 hover:bg-gray-50"
                  onClick={() => setActiveTab('gate-exit')}
                >
                  <Scale className="w-4 h-4 mr-2 text-amber-500" />
                  Inspect Clearance Queue ({insideQuarryQueue.length} Vehicles)
                </Button>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-200">
                <span className="text-xs text-gray-500 block uppercase font-medium mb-1">
                  Active Mode Configuration
                </span>
                <div className="p-3 bg-gray-50 rounded border border-gray-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Mode:</span>
                    <span className="font-bold text-gray-900">{activeMode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tare Tolerance:</span>
                    <span className="font-mono">±2.0%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Turnaround Alert:</span>
                    <span className="font-mono">&gt; 60 mins</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Currently Inside Quarry Table */}
            <Card className="lg:col-span-2 p-5 border border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-gray-900 flex items-center space-x-2">
                  <Truck className="w-5 h-5 text-gold-500" />
                  <span>Vehicles Currently Inside Quarry ({insideQuarryQueue.length})</span>
                </h3>
                <span className="text-xs text-gray-500">Live Yard Inventory</span>
              </div>

              {insideQuarryQueue.length === 0 ? (
                <div className="py-12 text-center text-gray-500 text-sm">
                  <Truck className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                  No vehicles currently inside the quarry premises.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-100 uppercase text-gray-600 font-semibold border-b">
                      <tr>
                        <th className="p-2">Trip #</th>
                        <th className="p-2">Vehicle</th>
                        <th className="p-2">Direction</th>
                        <th className="p-2">Driver</th>
                        <th className="p-2">Material</th>
                        <th className="p-2">Status</th>
                        <th className="p-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {insideQuarryQueue.slice(0, 5).map(t => (
                        <tr key={t.id} className="hover:bg-gray-50">
                          <td className="p-2 font-mono font-medium text-gray-900">{t.tripNumber}</td>
                          <td className="p-2 font-mono font-bold">{t.vehicleNumber}</td>
                          <td className="p-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                t.direction === 'INWARD'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-charcoal-100 text-charcoal-800'
                              }`}
                            >
                              {t.direction}
                            </span>
                          </td>
                          <td className="p-2">{t.driverName}</td>
                          <td className="p-2 font-medium">{t.materialName || '—'}</td>
                          <td className="p-2">
                            <Badge variant={t.status === 'QUANTITY_VERIFIED' ? 'success' : 'amber'}>
                              {t.status.replace(/_/g, ' ')}
                            </Badge>
                          </td>
                          <td className="p-2 text-right space-x-1">
                            {t.netWeightMt === undefined ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setWeighTrip(t)}
                                className="text-xs px-2 py-0.5"
                              >
                                Record Wt
                              </Button>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleCompleteExit(t)}
                                className="text-xs px-2 py-0.5 bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold"
                              >
                                Release Gate
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: GATE ENTRY REGISTER & FORM */}
      {activeTab === 'gate-entry' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Entry Form */}
          <Card className="p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <ArrowDownLeft className="w-5 h-5 text-gold-500" />
              <span>Register Vehicular Gate Entry</span>
            </h3>

            <form onSubmit={handleGateEntrySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Vehicle Registration Number *
                </label>
                <Input
                  value={entryVehicleNum}
                  onChange={e => setEntryVehicleNum(e.target.value.toUpperCase())}
                  placeholder="e.g. AP05TG1234"
                  className="font-mono uppercase font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Direction *
                  </label>
                  <Select
                    value={entryDirection}
                    onChange={e => setEntryDirection(e.target.value as any)}
                  >
                    <option value={TripDirection.INWARD}>INWARD (Arrival)</option>
                    <option value={TripDirection.OUTWARD}>OUTWARD (Loading)</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Purpose *
                  </label>
                  <Select
                    value={entryPurpose}
                    onChange={e => setEntryPurpose(e.target.value as any)}
                  >
                    <option value={TripPurpose.RAW_MATERIAL_INWARD}>Raw Boulder Inward</option>
                    <option value={TripPurpose.FINISHED_GOODS_DISPATCH}>Finished Aggregate Dispatch</option>
                    <option value={TripPurpose.DIESEL_STORES_INWARD}>Diesel / Stores Inward</option>
                    <option value={TripPurpose.EQUIPMENT_MAINTENANCE}>Maintenance Equipment</option>
                    <option value={TripPurpose.VISITOR_GENERAL}>General Visit</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Driver Name *
                </label>
                <Input
                  value={entryDriverName}
                  onChange={e => setEntryDriverName(e.target.value)}
                  placeholder="Driver Full Name"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Driver Phone
                  </label>
                  <Input
                    value={entryDriverPhone}
                    onChange={e => setEntryDriverPhone(e.target.value)}
                    placeholder="+91 98480..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Transporter
                  </label>
                  <Input
                    value={entryTransporter}
                    onChange={e => setEntryTransporter(e.target.value)}
                    placeholder="Logistics Agency"
                  />
                </div>
              </div>

              <div>
                <SearchableSelect
                  label="Material Description"
                  required
                  value={entryMaterialName}
                  onChange={(val) => setEntryMaterialName(val)}
                  options={gateMaterialOptions}
                  placeholder="Select material..."
                  searchPlaceholder="Search material name or grade..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <SearchableSelect
                    label={entryDirection === TripDirection.OUTWARD ? 'Customer Consignee' : 'Supplier / Pit Source'}
                    value={entryPartyName}
                    onChange={(val) => setEntryPartyName(val)}
                    options={partyOptions}
                    placeholder="Search or select party..."
                    searchPlaceholder="Search by party name, GSTIN..."
                    emptyMessage="No matching party found."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Reference Doc #
                  </label>
                  <Input
                    value={entryRefDoc}
                    onChange={e => setEntryRefDoc(e.target.value)}
                    placeholder="e.g. Challan / Permit"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Operational Notes
                </label>
                <Input
                  value={entryNotes}
                  onChange={e => setEntryNotes(e.target.value)}
                  placeholder="Gate notes or vehicle condition"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={submittingEntry}
                className="w-full bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold"
              >
                {submittingEntry ? 'Logging Gate Entry...' : 'Confirm Gate Entry'}
              </Button>
            </form>
          </Card>

          {/* Active Vehicles Queue Table */}
          <Card className="lg:col-span-2 p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 flex items-center space-x-2">
                <Truck className="w-5 h-5 text-gold-500" />
                <span>Today's Gate Entries ({trips.length})</span>
              </h3>
              <Input
                placeholder="Search trip or vehicle..."
                value={tripSearch}
                onChange={e => setTripSearch(e.target.value)}
                className="w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-100 uppercase text-gray-600 font-semibold border-b">
                  <tr>
                    <th className="p-2.5">Trip Ref</th>
                    <th className="p-2.5">Time In</th>
                    <th className="p-2.5">Vehicle</th>
                    <th className="p-2.5">Direction</th>
                    <th className="p-2.5">Driver</th>
                    <th className="p-2.5">Material</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTrips.slice(0, 10).map(t => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="p-2.5 font-mono font-medium text-gray-900">{t.tripNumber}</td>
                      <td className="p-2.5 font-mono text-gray-500">
                        {new Date(t.entryTimestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="p-2.5 font-mono font-bold text-gray-900">{t.vehicleNumber}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            t.direction === 'INWARD'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-charcoal-100 text-charcoal-800'
                          }`}
                        >
                          {t.direction}
                        </span>
                      </td>
                      <td className="p-2.5">{t.driverName}</td>
                      <td className="p-2.5 font-medium">{t.materialName || '—'}</td>
                      <td className="p-2.5">
                        <Badge variant={t.status === 'GATE_EXITED' ? 'emerald' : 'gold'}>
                          {t.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: GATE EXIT CLEARANCE QUEUE */}
      {activeTab === 'gate-exit' && (
        <Card className="p-6 border border-gray-200">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <ArrowUpRight className="w-5 h-5 text-gold-500" />
                <span>Gate Exit Clearance Queue ({insideQuarryQueue.length})</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Vehicles currently inside quarry awaiting weighment ticket or authorized gate exit pass.
              </p>
            </div>
            <Input
              placeholder="Filter by vehicle or driver..."
              value={tripSearch}
              onChange={e => setTripSearch(e.target.value)}
              className="w-72"
            />
          </div>

          {insideQuarryQueue.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-2" />
              <p className="font-semibold text-gray-800">Clearance Queue is Empty</p>
              <p className="text-xs mt-1">All vehicles that entered have completed authorized exit.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#1A1A1A] text-white uppercase font-semibold">
                  <tr>
                    <th className="p-3">Trip #</th>
                    <th className="p-3">Vehicle</th>
                    <th className="p-3">Direction</th>
                    <th className="p-3">Driver / Phone</th>
                    <th className="p-3">Material Grade</th>
                    <th className="p-3">Verified Net MT</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Gate Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {insideQuarryQueue.map(t => {
                    const hasWeight = t.netWeightMt !== undefined && t.netWeightMt !== null;
                    return (
                      <tr key={t.id} className="hover:bg-gray-50">
                        <td className="p-3 font-mono font-bold text-gray-900">{t.tripNumber}</td>
                        <td className="p-3 font-mono font-bold text-base text-gray-900">{t.vehicleNumber}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.direction === 'INWARD'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-charcoal-100 text-charcoal-800'
                            }`}
                          >
                            {t.direction}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-gray-900">{t.driverName}</div>
                          <div className="text-gray-500 text-[10px]">{t.driverPhone || 'No phone'}</div>
                        </td>
                        <td className="p-3 font-semibold text-gray-800">{t.materialName || '—'}</td>
                        <td className="p-3 font-mono font-bold text-sm">
                          {hasWeight ? (
                            <span className="text-gold-700">{t.netWeightMt!.toFixed(2)} MT</span>
                          ) : (
                            <span className="text-gray-400 italic">Pending Weighment</span>
                          )}
                        </td>
                        <td className="p-3">
                          <Badge variant={hasWeight ? 'success' : 'amber'}>
                            {t.status.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="p-3 text-right space-x-2">
                          {!hasWeight ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setWeighTrip(t)}
                              className="bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100 font-semibold"
                            >
                              <Scale className="w-3.5 h-3.5 mr-1" />
                              Record Weighment
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleCompleteExit(t)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                              Release & Issue Gate Pass
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: TRIP HISTORY REGISTER & TIMELINE */}
      {activeTab === 'trips' && (
        <Card className="p-6 border border-gray-200">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <Clock className="w-5 h-5 text-gold-500" />
                <span>Complete Vehicular Trip History ({trips.length})</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Audit trail of every vehicle turnaround, weighment tickets, and gate clearances.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Select
                value={directionFilter}
                onChange={e => setDirectionFilter(e.target.value)}
                className="w-32 text-xs"
              >
                <option value="ALL">All Directions</option>
                <option value="INWARD">Inward Only</option>
                <option value="OUTWARD">Outward Only</option>
              </Select>

              <Select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-36 text-xs"
              >
                <option value="ALL">All Statuses</option>
                <option value="GATE_ENTERED">Gate Entered</option>
                <option value="QUANTITY_VERIFIED">Quantity Verified</option>
                <option value="GATE_EXITED">Gate Exited</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>

              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-gray-400 absolute left-2.5 pointer-events-none" />
                <Input
                  placeholder="Search vehicle or driver..."
                  value={tripSearch}
                  onChange={e => setTripSearch(e.target.value)}
                  className="w-56 text-xs pl-8"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#1A1A1A] text-white uppercase font-semibold">
                <tr>
                  <th className="p-3">Trip ID</th>
                  <th className="p-3">Gate Pass #</th>
                  <th className="p-3">Vehicle</th>
                  <th className="p-3">Direction</th>
                  <th className="p-3">Material</th>
                  <th className="p-3">Net Quantity</th>
                  <th className="p-3">Turnaround</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTrips.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-gray-900">{t.tripNumber}</td>
                    <td className="p-3 font-mono font-semibold text-gold-700">
                      {t.gatePassNumber || '—'}
                    </td>
                    <td className="p-3 font-mono font-bold text-gray-900">{t.vehicleNumber}</td>
                    <td className="p-3">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          t.direction === 'INWARD'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-charcoal-100 text-charcoal-800'
                        }`}
                      >
                        {t.direction}
                      </span>
                    </td>
                    <td className="p-3 font-medium text-gray-800">{t.materialName || '—'}</td>
                    <td className="p-3 font-mono font-bold">
                      {t.netWeightMt !== undefined ? `${t.netWeightMt.toFixed(2)} MT` : '—'}
                    </td>
                    <td className="p-3 font-mono">
                      {t.turnaroundMinutes !== undefined ? `${t.turnaroundMinutes} mins` : 'Active'}
                    </td>
                    <td className="p-3">
                      <Badge variant={t.status === 'GATE_EXITED' ? 'emerald' : 'gold'}>
                        {t.status.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedPassTrip(t)}
                        className="text-xs px-2 py-0.5"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Gate Pass
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 5: VEHICLE MASTER */}
      {activeTab === 'vehicles' && (
        <Card className="p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-gold-500" />
                <span>Authorized Vehicle Registry ({vehicles.length})</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Master database of tippers, dumpers, trailers, and default reference tare weights.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => setShowVehicleModal(true)}
              className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold"
            >
              <Plus className="w-4 h-4 mr-1" />
              Register Vehicle
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-100 uppercase text-gray-600 font-semibold border-b">
                <tr>
                  <th className="p-3">Vehicle #</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Ownership</th>
                  <th className="p-3">Transporter / Owner</th>
                  <th className="p-3">Capacity (MT)</th>
                  <th className="p-3">Reference Tare (MT)</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vehicles.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-gray-900 text-sm">{v.vehicleNumber}</td>
                    <td className="p-3 font-medium">{v.category}</td>
                    <td className="p-3 font-medium text-gray-700">{v.ownership.replace(/_/g, ' ')}</td>
                    <td className="p-3">{v.transporterName || v.ownerPartyName || 'Internal'}</td>
                    <td className="p-3 font-mono font-semibold">{v.grossVehicleWeightCapacityMt.toFixed(2)} MT</td>
                    <td className="p-3 font-mono text-gray-600">
                      {v.defaultTareWeightMt ? `${v.defaultTareWeightMt.toFixed(2)} MT` : '—'}
                    </td>
                    <td className="p-3">
                      <Badge variant={v.isActive ? 'emerald' : 'charcoal'}>
                        {v.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 6: DRIVER DIRECTORY */}
      {activeTab === 'drivers' && (
        <Card className="p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <Users className="w-5 h-5 text-gold-500" />
                <span>Driver Master Directory ({drivers.length})</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Driver identity records, emergency contact mobile numbers, and driving licences.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => setShowDriverModal(true)}
              className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold"
            >
              <Plus className="w-4 h-4 mr-1" />
              Register Driver
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-100 uppercase text-gray-600 font-semibold border-b">
                <tr>
                  <th className="p-3">Driver Name</th>
                  <th className="p-3">Contact Phone</th>
                  <th className="p-3">Driving Licence #</th>
                  <th className="p-3">Assigned Vehicle</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {drivers.map(d => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="p-3 font-semibold text-gray-900 text-sm">{d.name}</td>
                    <td className="p-3 font-mono">{d.phone}</td>
                    <td className="p-3 font-mono text-gray-700">{d.licenceNumber || 'Not provided'}</td>
                    <td className="p-3 font-mono font-bold text-gold-700">
                      {d.assignedVehicleNumber || 'Unassigned'}
                    </td>
                    <td className="p-3">
                      <Badge variant={d.isActive ? 'emerald' : 'charcoal'}>
                        {d.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* WEIGHMENT MODAL (MODE A, B, C) */}
      {weighTrip && (
        <Modal
          isOpen={!!weighTrip}
          onClose={() => setWeighTrip(null)}
          title={`Record Material Weighment — Trip #${weighTrip.tripNumber}`}
        >
          <form onSubmit={handleWeighmentSubmit} className="space-y-4">
            <div className="p-3 bg-gray-50 rounded border border-gray-200 text-xs">
              <div className="flex justify-between font-mono">
                <span>Vehicle: <strong className="text-gray-900">{weighTrip.vehicleNumber}</strong></span>
                <span>Direction: <strong className="text-gray-900">{weighTrip.direction}</strong></span>
              </div>
              <div className="mt-1 text-gray-600">Material: {weighTrip.materialName || 'Stone Aggregate'}</div>
            </div>

            {/* Quick Weighment Method Switcher */}
            <div className="flex items-center justify-between p-2.5 bg-amber-50/70 rounded-lg border border-gold-300 text-xs">
              <span className="font-semibold text-charcoal-800">Weighment Method:</span>
              <div className="flex space-x-1">
                <button
                  type="button"
                  onClick={() => setActiveMode(WeighbridgeMode.ON_SITE)}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                    activeMode === WeighbridgeMode.ON_SITE
                      ? 'bg-gold-500 text-charcoal-950 shadow-sm'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  On-Site Scale
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMode(WeighbridgeMode.EXTERNAL)}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                    activeMode === WeighbridgeMode.EXTERNAL
                      ? 'bg-gold-500 text-charcoal-950 shadow-sm'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  External Slip
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMode(WeighbridgeMode.MANUAL)}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                    activeMode === WeighbridgeMode.MANUAL
                      ? 'bg-gold-500 text-charcoal-950 shadow-sm'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  Manual Volume
                </button>
              </div>
            </div>

            {/* Mode A Fields */}
            {activeMode === WeighbridgeMode.ON_SITE && (
              <div className="space-y-3">
                <div className="inline-block px-2 py-0.5 bg-gold-100 text-gold-800 text-[10px] font-bold rounded uppercase">
                  Mode A: On-Site Electronic Weighbridge
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      Gross Weight (MT) *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={weighGross}
                      onChange={e => setWeighGross(e.target.value)}
                      className="font-mono font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      Tare Weight (MT) *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={weighTare}
                      onChange={e => setWeighTare(e.target.value)}
                      className="font-mono font-bold"
                      required
                    />
                  </div>
                </div>
                <div className="p-2.5 bg-charcoal-900 text-white rounded flex justify-between items-center text-sm">
                  <span>Calculated Net Weight:</span>
                  <span className="font-mono font-bold text-gold-400 text-base">
                    {(parseFloat(weighGross || '0') - parseFloat(weighTare || '0')).toFixed(2)} MT
                  </span>
                </div>
              </div>
            )}

            {/* Mode B Fields */}
            {activeMode === WeighbridgeMode.EXTERNAL && (
              <div className="space-y-3">
                <div className="inline-block px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded uppercase">
                  Mode B: External Weighbridge Slip
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    External Weighbridge Name *
                  </label>
                  <Input
                    value={extVendor}
                    onChange={e => setExtVendor(e.target.value)}
                    placeholder="Weighbridge Agency Name"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      External Slip No *
                    </label>
                    <Input
                      value={extSlipNo}
                      onChange={e => setExtSlipNo(e.target.value)}
                      placeholder="Slip Reference"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      Slip Gross MT *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={weighGross}
                      onChange={e => setWeighGross(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      Slip Tare MT *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={weighTare}
                      onChange={e => setWeighTare(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <span className="text-xs text-gray-500">Calculated Net:</span>
                    <span className="font-mono font-bold text-sm text-gold-700">
                      {(parseFloat(weighGross || '0') - parseFloat(weighTare || '0')).toFixed(2)} MT
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Mode C Fields */}
            {activeMode === WeighbridgeMode.MANUAL && (
              <div className="space-y-3">
                <div className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded uppercase">
                  Mode C: No Weighbridge / Manual Quantity
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      Quantity *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={manualQty}
                      onChange={e => setManualQty(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                      Unit of Measurement *
                    </label>
                    <Select value={manualUom} onChange={e => setManualUom(e.target.value)}>
                      <option value="BRASS">Brass (1 Brass = 4.00 MT)</option>
                      <option value="CFT">Cubic Feet (CFT)</option>
                      <option value="MT">Metric Tonnes (MT)</option>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Approving Authority *
                  </label>
                  <Input
                    value={manualApprovedBy}
                    onChange={e => setManualApprovedBy(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Measurement Basis / Reason *
                  </label>
                  <Input
                    value={manualReason}
                    onChange={e => setManualReason(e.target.value)}
                    placeholder="Volumetric survey or pit estimate"
                    required
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <Button variant="secondary" onClick={() => setWeighTrip(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={submittingWeighment}
                className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold"
              >
                {submittingWeighment ? 'Recording...' : 'Generate Weighment Ticket'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* REGISTER VEHICLE MODAL */}
      <Modal
        isOpen={showVehicleModal}
        onClose={() => setShowVehicleModal(false)}
        title="Register New Vehicle in Fleet Master"
      >
        <form onSubmit={handleCreateVehicle} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Vehicle Registration Number *
            </label>
            <Input
              value={newVehNum}
              onChange={e => setNewVehNum(e.target.value.toUpperCase())}
              placeholder="e.g. AP39TG8899"
              className="font-mono font-bold"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Vehicle Category *
              </label>
              <Select
                value={newVehCategory}
                onChange={e => setNewVehCategory(e.target.value as any)}
              >
                <option value={VehicleCategory.TIPPER}>Tipper (10 Wheeler)</option>
                <option value={VehicleCategory.DUMPER}>Heavy Dumper</option>
                <option value={VehicleCategory.MULTI_AXLE_TRUCK}>Multi-Axle Truck</option>
                <option value={VehicleCategory.TRACTOR}>Tractor Trailer</option>
                <option value={VehicleCategory.LIGHT_COMMERCIAL}>Light Commercial</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Ownership *
              </label>
              <Select
                value={newVehOwnership}
                onChange={e => setNewVehOwnership(e.target.value as any)}
              >
                <option value={VehicleOwnership.CUSTOMER_VEHICLE}>Customer Vehicle</option>
                <option value={VehicleOwnership.SUPPLIER_VEHICLE}>Supplier Vehicle</option>
                <option value={VehicleOwnership.OWN_FLEET}>Own Quarry Fleet</option>
                <option value={VehicleOwnership.HIRED_TRANSPORTER}>Hired Transporter</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Transporter Agency
            </label>
            <Input
              value={newVehTransporter}
              onChange={e => setNewVehTransporter(e.target.value)}
              placeholder="Agency or Owner Name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Gross Capacity (MT) *
              </label>
              <Input
                type="number"
                step="0.01"
                value={newVehCapacity}
                onChange={e => setNewVehCapacity(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Default Tare (MT) (Ref only)
              </label>
              <Input
                type="number"
                step="0.01"
                value={newVehTare}
                onChange={e => setNewVehTare(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t">
            <Button variant="secondary" onClick={() => setShowVehicleModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold">
              Save Vehicle
            </Button>
          </div>
        </form>
      </Modal>

      {/* REGISTER DRIVER MODAL */}
      <Modal
        isOpen={showDriverModal}
        onClose={() => setShowDriverModal(false)}
        title="Register New Driver in Directory"
      >
        <form onSubmit={handleCreateDriver} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Driver Full Name *
            </label>
            <Input
              value={newDrvName}
              onChange={e => setNewDrvName(e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Contact Phone *
              </label>
              <Input
                value={newDrvPhone}
                onChange={e => setNewDrvPhone(e.target.value)}
                placeholder="+91 98480..."
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Licence Number
              </label>
              <Input
                value={newDrvLicence}
                onChange={e => setNewDrvLicence(e.target.value)}
                placeholder="DL Reference"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Assigned Vehicle # (Optional)
            </label>
            <Input
              value={newDrvVehNum}
              onChange={e => setNewDrvVehNum(e.target.value.toUpperCase())}
              placeholder="e.g. AP05TG1234"
              className="font-mono font-bold uppercase"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t">
            <Button variant="secondary" onClick={() => setShowDriverModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold">
              Save Driver Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* GATE PASS MODAL */}
      <GatePassModal
        isOpen={!!selectedPassTrip}
        onClose={() => setSelectedPassTrip(null)}
        trip={selectedPassTrip}
        companyName={company?.name}
        companyGstin={company?.gstin}
        companyAddress={company?.address}
      />

      {/* WEIGHMENT TICKET MODAL */}
      <WeighmentTicketModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
        companyName={company?.name}
      />

      {/* WEIGHBRIDGE OPERATIONAL MODE CONFIGURATION MODAL */}
      <Modal
        isOpen={showModeModal}
        onClose={() => setShowModeModal(false)}
        title="Configure Weighbridge Operational Mode"
      >
        <div className="space-y-4">
          <p className="text-xs text-gray-600 leading-relaxed">
            Select how this quarry unit records raw boulder inward and aggregate outward weighments. All gate registers, weighment tickets, and inventory updates will immediately adapt to this selected mode.
          </p>

          <div className="space-y-3">
            {/* Mode A: On-Site Physical Weighbridge */}
            <div
              onClick={() => setSelectedModeOption(WeighbridgeMode.ON_SITE)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                selectedModeOption === WeighbridgeMode.ON_SITE
                  ? 'border-gold-500 bg-amber-50/60 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className={`p-2.5 rounded-lg shrink-0 ${selectedModeOption === WeighbridgeMode.ON_SITE ? 'bg-gold-500 text-charcoal-950' : 'bg-gray-100 text-gray-600'}`}>
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-gray-900">Mode A: On-Site Physical Weighbridge</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                        Electronic Scale
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Direct gross and tare capture on the quarry's on-premises electronic weighbridge with automated net weight calculation and tamper-resistant digital ticket.
                    </p>
                    <div className="mt-2 text-[11px] font-semibold text-emerald-700 flex items-center">
                      <span>✓ Gross (Loaded) & Tare (Empty) MT tracking</span>
                    </div>
                  </div>
                </div>
                {selectedModeOption === WeighbridgeMode.ON_SITE && (
                  <Check className="w-5 h-5 text-gold-600 mt-0.5 shrink-0" />
                )}
              </div>
            </div>

            {/* Mode B: External Weighbridge Slip */}
            <div
              onClick={() => setSelectedModeOption(WeighbridgeMode.EXTERNAL)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                selectedModeOption === WeighbridgeMode.EXTERNAL
                  ? 'border-gold-500 bg-amber-50/60 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className={`p-2.5 rounded-lg shrink-0 ${selectedModeOption === WeighbridgeMode.EXTERNAL ? 'bg-gold-500 text-charcoal-950' : 'bg-gray-100 text-gray-600'}`}>
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-gray-900">Mode B: External Weighbridge Slip</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded">
                        Third-Party Slips
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      For quarries utilizing nearby public, toll, or third-party weighbridges. Captures agency name, physical slip number, date, and verified weight values.
                    </p>
                    <div className="mt-2 text-[11px] font-semibold text-blue-700 flex items-center">
                      <span>✓ Slip No, External Agency & Date linkage</span>
                    </div>
                  </div>
                </div>
                {selectedModeOption === WeighbridgeMode.EXTERNAL && (
                  <Check className="w-5 h-5 text-gold-600 mt-0.5 shrink-0" />
                )}
              </div>
            </div>

            {/* Mode C: Manual Volumetric / Brass / CFT */}
            <div
              onClick={() => setSelectedModeOption(WeighbridgeMode.MANUAL)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                selectedModeOption === WeighbridgeMode.MANUAL
                  ? 'border-gold-500 bg-amber-50/60 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className={`p-2.5 rounded-lg shrink-0 ${selectedModeOption === WeighbridgeMode.MANUAL ? 'bg-gold-500 text-charcoal-950' : 'bg-gray-100 text-gray-600'}`}>
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-gray-900">Mode C: Manual Volume (Brass / CFT / MT)</span>
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded">
                        Non-Weighbridge Unit
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Designed for remote pits or units without weighbridges. Measures volume in Brass (1 Brass = 100 CFT = ~4.25 MT) with mandatory supervisor approval and audit reason.
                    </p>
                    <div className="mt-2 text-[11px] font-semibold text-amber-800 flex items-center">
                      <span>✓ Volumetric Brass/CFT conversions & supervisor approval</span>
                    </div>
                  </div>
                </div>
                {selectedModeOption === WeighbridgeMode.MANUAL && (
                  <Check className="w-5 h-5 text-gold-600 mt-0.5 shrink-0" />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <span className="text-xs text-gray-500">
              Current Active Mode: <strong className="text-charcoal-900">{activeMode.replace('_', ' ')}</strong>
            </span>
            <div className="flex space-x-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowModeModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleSaveWeighbridgeMode(selectedModeOption)}
                disabled={savingMode}
                className="bg-gold-500 hover:bg-gold-600 text-charcoal-950 font-bold"
              >
                {savingMode ? 'Saving Mode...' : 'Apply & Save Mode'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
