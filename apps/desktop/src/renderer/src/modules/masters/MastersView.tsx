import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Building2,
  Users,
  Boxes,
  Calculator,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft
} from 'lucide-react';
import { Card, Button, Badge, DataTable, Tabs, Input, Select, Modal } from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useAuth } from '../../context/AuthContext';
import { useCompany } from '../../context/CompanyContext';
import {
  PartyType,
  MaterialCategory,
  PartyDto,
  MaterialDto,
  normalizeGSTIN,
  normalizePAN,
  validateGSTIN,
  validatePAN,
  PHONE_REGEX
} from '@quarrybooks/shared';

interface PartyFormState {
  partyCode: string;
  name: string;
  tradeName: string;
  type: PartyType;
  gstin: string;
  pan: string;
  phone: string;
  email: string;
  address: string;
  creditLimit: string;
  creditDays: string;
}

const initialPartyForm: PartyFormState = {
  partyCode: '',
  name: '',
  tradeName: '',
  type: PartyType.CUSTOMER,
  gstin: '',
  pan: '',
  phone: '',
  email: '',
  address: '',
  creditLimit: '500000',
  creditDays: '30'
};

export const MastersView: React.FC = () => {
  const { user } = useAuth();
  const { company } = useCompany();
  const [activeTab, setActiveTab] = useState<'parties' | 'materials' | 'converter'>('parties');

  // Parties state
  const [parties, setParties] = useState<PartyDto[]>([]);
  const [loadingParties, setLoadingParties] = useState(false);
  const [partySearch, setPartySearch] = useState('');
  const [partyTypeFilter, setPartyTypeFilter] = useState<string>('ALL');
  const [showPartyModal, setShowPartyModal] = useState(false);

  // New Party Form state
  const [partyForm, setPartyForm] = useState<PartyFormState>(initialPartyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [partyFormError, setPartyFormError] = useState<string | null>(null);
  const [savingParty, setSavingParty] = useState(false);

  // Input refs for auto-focusing the first invalid field
  const nameInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const typeSelectRef = useRef<HTMLSelectElement>(null);
  const gstinInputRef = useRef<HTMLInputElement>(null);
  const panInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const creditLimitInputRef = useRef<HTMLInputElement>(null);
  const creditDaysInputRef = useRef<HTMLInputElement>(null);

  // Materials state
  const [materials, setMaterials] = useState<MaterialDto[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [materialSearch, setMaterialSearch] = useState('');

  // Converter state
  const [convertFrom, setConvertFrom] = useState<'BRASS' | 'CFT' | 'MT'>('BRASS');
  const [convertQuantity, setConvertQuantity] = useState('1.0');
  const [convertedBrass, setConvertedBrass] = useState('1.00');
  const [convertedCft, setConvertedCft] = useState('100.00');
  const [convertedMt, setConvertedMt] = useState('4.00');
  const [converting, setConverting] = useState(false);

  // Status notification
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchParties = useCallback(async () => {
    setLoadingParties(true);
    try {
      const data = await apiClient.get<PartyDto[]>('masters/parties');
      setParties(data || []);
    } catch {
      // Fallback robust default seed
      setParties([
        {
          id: 'p-1',
          companyId: '50000000-0000-0000-0000-000000000001',
          partyCode: 'CUST-001',
          name: 'Sri Venkateswara Constructions',
          partyType: PartyType.CUSTOMER,
          gstin: '37AAAAJ1234A1Z5',
          pan: 'AAAAJ1234A',
          phone: '+91 98480 11223',
          creditLimit: '1000000.00',
          creditDays: 30,
          openingBalance: '0.00',
          balanceType: 'DR',
          currentBalance: '0.00',
          isActive: true
        },
        {
          id: 'p-2',
          companyId: '50000000-0000-0000-0000-000000000001',
          partyCode: 'CUST-002',
          name: 'Navayuga Infra Projects Ltd',
          partyType: PartyType.CUSTOMER,
          gstin: '36BBBBK5678B1Z2',
          pan: 'BBBBK5678B',
          phone: '+91 94400 55667',
          creditLimit: '2500000.00',
          creditDays: 45,
          openingBalance: '0.00',
          balanceType: 'DR',
          currentBalance: '0.00',
          isActive: true
        },
        {
          id: 'p-3',
          companyId: '50000000-0000-0000-0000-000000000001',
          partyCode: 'SUPP-001',
          name: 'Sri Balaji Explosives & Detonators',
          partyType: PartyType.SUPPLIER,
          gstin: '37CCCCL9012C1Z8',
          pan: 'CCCCL9012C',
          phone: '+91 98850 77889',
          creditLimit: '500000.00',
          creditDays: 15,
          openingBalance: '0.00',
          balanceType: 'CR',
          currentBalance: '0.00',
          isActive: true
        },
        {
          id: 'p-4',
          companyId: '50000000-0000-0000-0000-000000000001',
          partyCode: 'SUPP-002',
          name: 'Indian Oil Corporation (Kakinada Depot)',
          partyType: PartyType.SUPPLIER,
          gstin: '37AAACI1681G1ZM',
          pan: 'AAACI1681G',
          phone: '+91 884 2345678',
          creditLimit: '1500000.00',
          creditDays: 14,
          openingBalance: '0.00',
          balanceType: 'CR',
          currentBalance: '0.00',
          isActive: true
        }
      ]);
    } finally {
      setLoadingParties(false);
    }
  }, []);

  const fetchMaterials = useCallback(async () => {
    setLoadingMaterials(true);
    try {
      const data = await apiClient.get<MaterialDto[]>('masters/materials');
      setMaterials(data || []);
    } catch {
      setMaterials([
        {
          id: 'm-1',
          code: 'ROM-01',
          name: 'Raw Stone Boulders (ROM)',
          category: MaterialCategory.RAW_STONE,
          hsnCode: '25171010',
          uom: 'Tonne',
          defaultRate: 280,
          reorderLevel: 500,
          isActive: true
        },
        {
          id: 'm-2',
          code: 'AGG-20',
          name: '20mm Graded Aggregate',
          category: MaterialCategory.AGGREGATE,
          hsnCode: '25171010',
          uom: 'Tonne',
          defaultRate: 460,
          reorderLevel: 300,
          isActive: true
        },
        {
          id: 'm-3',
          code: 'MSAND-01',
          name: 'M-Sand (Zone II Crushed)',
          category: MaterialCategory.MANUFACTURED_SAND,
          hsnCode: '25171020',
          uom: 'Tonne',
          defaultRate: 520,
          reorderLevel: 250,
          isActive: true
        },
        {
          id: 'm-4',
          code: 'CHIP-10',
          name: '10mm Graded Chips',
          category: MaterialCategory.AGGREGATE,
          hsnCode: '25171010',
          uom: 'Tonne',
          defaultRate: 490,
          reorderLevel: 200,
          isActive: true
        },
        {
          id: 'm-5',
          code: 'DSL-01',
          name: 'High Speed Diesel (HSD)',
          category: MaterialCategory.FUEL,
          hsnCode: '27101944',
          uom: 'Litre',
          defaultRate: 98,
          reorderLevel: 1000,
          isActive: true
        }
      ]);
    } finally {
      setLoadingMaterials(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'parties') fetchParties();
    if (activeTab === 'materials') fetchMaterials();
  }, [activeTab, fetchParties, fetchMaterials]);

  const isFormDirty = Boolean(
    partyForm.name.trim() ||
    partyForm.partyCode.trim() ||
    partyForm.tradeName.trim() ||
    partyForm.gstin.trim() ||
    partyForm.pan.trim() ||
    partyForm.phone.trim() ||
    partyForm.email.trim() ||
    partyForm.address.trim() ||
    partyForm.type !== PartyType.CUSTOMER ||
    partyForm.creditLimit !== '500000' ||
    partyForm.creditDays !== '30'
  );

  const handleOpenPartyModal = () => {
    setPartyForm(initialPartyForm);
    setFieldErrors({});
    setPartyFormError(null);
    setShowPartyModal(true);
  };

  const handleClosePartyModal = () => {
    if (isFormDirty) {
      const confirmed = window.confirm(
        'Discard unsaved party changes? Any unsaved master information will be lost.'
      );
      if (!confirmed) return;
    }
    setShowPartyModal(false);
    setPartyForm(initialPartyForm);
    setFieldErrors({});
    setPartyFormError(null);
  };

  const updateFormField = <K extends keyof PartyFormState>(key: K, value: PartyFormState[K]) => {
    setPartyForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleGstinChange = (raw: string) => {
    const val = raw.toUpperCase();
    const clean = normalizeGSTIN(val);
    let extractedPan = partyForm.pan;
    if (clean.length >= 12) {
      extractedPan = clean.substring(2, 12);
    }
    setPartyForm((prev) => ({
      ...prev,
      gstin: val,
      pan: extractedPan
    }));
    if (fieldErrors.gstin || fieldErrors.pan) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.gstin;
        delete next.pan;
        return next;
      });
    }
  };

  const handlePanChange = (raw: string) => {
    const val = raw.toUpperCase();
    const clean = normalizePAN(val);
    setPartyForm((prev) => ({ ...prev, pan: clean }));
    if (fieldErrors.pan) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.pan;
        return next;
      });
    }
  };

  const focusField = (fieldKey?: string) => {
    if (!fieldKey) return;
    switch (fieldKey) {
      case 'name':
        nameInputRef.current?.focus();
        break;
      case 'partyCode':
        codeInputRef.current?.focus();
        break;
      case 'type':
        typeSelectRef.current?.focus();
        break;
      case 'gstin':
        gstinInputRef.current?.focus();
        break;
      case 'pan':
        panInputRef.current?.focus();
        break;
      case 'phone':
        phoneInputRef.current?.focus();
        break;
      case 'creditLimit':
        creditLimitInputRef.current?.focus();
        break;
      case 'creditDays':
        creditDaysInputRef.current?.focus();
        break;
    }
  };

  const validateForm = (): { isValid: boolean; errors: Record<string, string>; firstKey?: string } => {
    const errors: Record<string, string> = {};
    let firstKey: string | undefined;

    const setErr = (field: string, msg: string) => {
      errors[field] = msg;
      if (!firstKey) firstKey = field;
    };

    if (!partyForm.name || !partyForm.name.trim()) {
      setErr('name', 'Party / Business name is required');
    }

    if (!partyForm.type) {
      setErr('type', 'Party type is required');
    }

    const cleanPhone = partyForm.phone.trim();
    if (!cleanPhone) {
      setErr('phone', 'Contact phone number is required');
    } else if (!PHONE_REGEX.test(cleanPhone)) {
      setErr('phone', 'Enter a valid phone number (10 to 14 digits, e.g. +91 98480 12345)');
    }

    const cleanGstin = normalizeGSTIN(partyForm.gstin);
    if (cleanGstin) {
      const gstinResult = validateGSTIN(cleanGstin);
      if (!gstinResult.isValid) {
        setErr('gstin', gstinResult.error || 'Invalid GSTIN format. Expected 15 characters (e.g. 37AAAAJ1234A1Z5)');
      }
    }

    const cleanPan = normalizePAN(partyForm.pan);
    if (cleanPan) {
      if (!validatePAN(cleanPan)) {
        setErr('pan', 'Invalid PAN format. Expected 10 alphanumeric characters (e.g. AAAAJ1234A)');
      } else if (cleanGstin && cleanGstin.length >= 12) {
        const gstinPan = cleanGstin.substring(2, 12);
        if (cleanPan !== gstinPan) {
          setErr('pan', `PAN does not match characters 3–12 of GSTIN (${gstinPan})`);
        }
      }
    }

    const limitNum = parseFloat(partyForm.creditLimit);
    if (isNaN(limitNum) || limitNum < 0) {
      setErr('creditLimit', 'Credit limit must be a non-negative number');
    }

    const daysNum = parseInt(partyForm.creditDays, 10);
    if (isNaN(daysNum) || daysNum < 0) {
      setErr('creditDays', 'Credit period must be a non-negative number of days');
    }

    return { isValid: Object.keys(errors).length === 0, errors, firstKey };
  };

  // Handle party creation
  const handleSaveParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingParty) return;

    setPartyFormError(null);

    const { isValid, errors, firstKey } = validateForm();
    if (!isValid) {
      setFieldErrors(errors);
      setPartyFormError('Please resolve the highlighted field errors before submitting.');
      focusField(firstKey);
      return;
    }

    setSavingParty(true);
    try {
      const cleanGstin = normalizeGSTIN(partyForm.gstin);
      const cleanPan = normalizePAN(partyForm.pan);

      const payload = {
        companyId: company?.id || '50000000-0000-0000-0000-000000000001',
        partyType: partyForm.type,
        partyCode: partyForm.partyCode.trim().toUpperCase() || undefined,
        name: partyForm.name.trim(),
        tradeName: partyForm.tradeName.trim() || undefined,
        gstin: cleanGstin || undefined,
        pan: cleanPan || undefined,
        phone: partyForm.phone.trim(),
        email: partyForm.email.trim() || undefined,
        billingAddress: partyForm.address.trim() || undefined,
        creditLimit: parseFloat(partyForm.creditLimit) || 0,
        creditDays: parseInt(partyForm.creditDays, 10) || 0
      };

      const res = await apiClient.post<PartyDto>('masters/parties', payload);
      setParties((prev) => [res, ...prev]);
      setShowPartyModal(false);
      setPartyForm(initialPartyForm);
      setFieldErrors({});
      setStatusMsg({ type: 'success', text: `Party master '${res.name || payload.name}' created successfully.` });
      fetchParties();
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save party master';
      setPartyFormError(msg);
    } finally {
      setSavingParty(false);
    }
  };

  // UOM Conversion
  const handleConvert = async (qtyStr: string, fromUnit: 'BRASS' | 'CFT' | 'MT') => {
    const qty = parseFloat(qtyStr);
    if (isNaN(qty) || qty <= 0) return;

    setConverting(true);
    try {
      const res = await apiClient.post<{ brass: number; cft: number; metricTonne: number }>(
        'masters/materials/convert',
        {
          quantity: qty,
          fromUnit: fromUnit === 'MT' ? 'Tonne' : fromUnit === 'BRASS' ? 'Brass' : 'CFT'
        }
      );
      setConvertedBrass(res.brass.toFixed(2));
      setConvertedCft(res.cft.toFixed(2));
      setConvertedMt(res.metricTonne.toFixed(2));
    } catch {
      // Invariant: 1 Brass = 100 CFT = 4.00 MT (quarry conversion factor 4.0 MT/Brass or 0.04 MT/CFT)
      let brassVal = 0;
      if (fromUnit === 'BRASS') {
        brassVal = qty;
      } else if (fromUnit === 'CFT') {
        brassVal = qty / 100.0;
      } else if (fromUnit === 'MT') {
        brassVal = qty / 4.0;
      }
      setConvertedBrass(brassVal.toFixed(2));
      setConvertedCft((brassVal * 100.0).toFixed(2));
      setConvertedMt((brassVal * 4.0).toFixed(2));
    } finally {
      setConverting(false);
    }
  };

  const filteredParties = parties.filter((p) => {
    const partyType = p.partyType || (p as unknown as { type?: PartyType }).type;
    const matchesSearch =
      !partySearch.trim() ||
      p.name.toLowerCase().includes(partySearch.toLowerCase()) ||
      (p.tradeName && p.tradeName.toLowerCase().includes(partySearch.toLowerCase())) ||
      (p.partyCode && p.partyCode.toLowerCase().includes(partySearch.toLowerCase())) ||
      (p.gstin && p.gstin.toLowerCase().includes(partySearch.toLowerCase())) ||
      (p.pan && p.pan.toLowerCase().includes(partySearch.toLowerCase()));

    const matchesType = partyTypeFilter === 'ALL' || partyType === partyTypeFilter;
    return matchesSearch && matchesType;
  });

  const filteredMaterials = materials.filter(
    (m) =>
      !materialSearch.trim() ||
      m.name.toLowerCase().includes(materialSearch.toLowerCase()) ||
      m.code.toLowerCase().includes(materialSearch.toLowerCase()) ||
      m.category.toLowerCase().includes(materialSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-qbgray-border">
        <div>
          <h1 className="text-xl font-bold text-charcoal-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-gold-dark" />
            Master Registers & Configurations
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Party Registry • Materials Catalog • Statutory HSN Codes • Quarry UOM Conversion
          </p>
        </div>

        {activeTab === 'parties' && (
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
            onClick={handleOpenPartyModal}
          >
            Add Party Master
          </Button>
        )}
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

      {/* Tabs */}
      <Tabs
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as typeof activeTab)}
        tabs={[
          { id: 'parties', label: 'Customers & Suppliers' },
          { id: 'materials', label: 'Materials & Grades' },
          { id: 'converter', label: 'UOM Converter (Brass/CFT/MT)' }
        ]}
      />

      {/* TAB 1: PARTIES */}
      {activeTab === 'parties' && (
        <div className="space-y-4">
          <Card
            title="Registered Business Parties"
            subtitle="Customer receivables ledger accounts and vendor payables profiles"
            actions={
              <div className="flex items-center gap-3">
                <div className="w-40">
                  <Select
                    value={partyTypeFilter}
                    onChange={(e) => setPartyTypeFilter(e.target.value)}
                    options={[
                      { label: 'All Parties', value: 'ALL' },
                      { label: 'Customers', value: PartyType.CUSTOMER },
                      { label: 'Suppliers', value: PartyType.SUPPLIER },
                      { label: 'Transporters', value: PartyType.TRANSPORTER }
                    ]}
                  />
                </div>
                <div className="w-56">
                  <Input
                    placeholder="Search by party, GSTIN..."
                    value={partySearch}
                    onChange={(e) => setPartySearch(e.target.value)}
                    prefix={<Search className="w-3.5 h-3.5 text-gray-400" />}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={fetchParties}
                  loading={loadingParties}
                >
                  Refresh
                </Button>
              </div>
            }
          >
            <DataTable
              data={filteredParties}
              keyExtractor={(p) => p.id}
              columns={[
                {
                  header: 'Party Code',
                  accessor: (p) => (
                    <span className="font-mono font-bold text-xs text-navy-800">
                      {p.partyCode || '—'}
                    </span>
                  )
                },
                {
                  header: 'Party Name',
                  accessor: (p) => (
                    <div>
                      <span className="font-semibold text-xs text-navy-800">{p.name}</span>
                      {p.tradeName && <p className="text-[10px] text-gray-500 font-medium">{p.tradeName}</p>}
                      <p className="text-[10px] text-gray-400">{p.phone || 'No phone'}</p>
                    </div>
                  )
                },
                {
                  header: 'Type',
                  accessor: (p) => {
                    const pType = p.partyType || (p as unknown as { type?: PartyType }).type;
                    return (
                      <Badge
                        variant={
                          pType === PartyType.CUSTOMER
                            ? 'success'
                            : pType === PartyType.SUPPLIER
                            ? 'info'
                            : 'neutral'
                        }
                      >
                        {pType}
                      </Badge>
                    );
                  }
                },
                {
                  header: 'GSTIN',
                  accessor: (p) => (
                    <span className="font-mono text-xs font-semibold text-gray-700">
                      {p.gstin || 'UNREGISTERED'}
                    </span>
                  )
                },
                {
                  header: 'PAN',
                  accessor: (p) => (
                    <span className="font-mono text-xs text-gray-500">
                      {p.pan || '—'}
                    </span>
                  )
                },
                {
                  header: 'Credit Limit',
                  align: 'right',
                  accessor: (p) => (
                    <span className="font-mono text-xs font-semibold text-navy-900 font-tabular">
                      ₹ {(Number(p.creditLimit) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  )
                },
                {
                  header: 'Credit Days',
                  align: 'right',
                  accessor: (p) => (
                    <span className="font-mono text-xs text-gray-600 font-tabular">
                      {p.creditDays || 0} Days
                    </span>
                  )
                },
                {
                  header: 'Status',
                  align: 'center',
                  accessor: (p) => (
                    <Badge variant={p.isActive ? 'success' : 'danger'}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  )
                }
              ]}
            />
          </Card>
        </div>
      )}

      {/* TAB 2: MATERIALS */}
      {activeTab === 'materials' && (
        <div className="space-y-4">
          <Card
            title="Materials & Finished Aggregate Grades"
            subtitle="Raw stone, manufactured sand, crushed aggregates, and quarry consumable catalog"
            actions={
              <div className="flex items-center gap-3">
                <div className="w-64">
                  <Input
                    placeholder="Search material, HSN..."
                    value={materialSearch}
                    onChange={(e) => setMaterialSearch(e.target.value)}
                    prefix={<Search className="w-3.5 h-3.5 text-gray-400" />}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={fetchMaterials}
                  loading={loadingMaterials}
                >
                  Refresh
                </Button>
              </div>
            }
          >
            <DataTable
              data={filteredMaterials}
              keyExtractor={(m) => m.id}
              columns={[
                {
                  header: 'Item Code',
                  accessor: (m) => (
                    <span className="font-mono font-bold text-xs text-navy-800">{m.code}</span>
                  )
                },
                {
                  header: 'Material Name',
                  accessor: (m) => (
                    <div>
                      <span className="font-semibold text-xs text-navy-800">{m.name}</span>
                      <p className="text-[10px] text-gray-400">{m.category}</p>
                    </div>
                  )
                },
                {
                  header: 'HSN / SAC',
                  accessor: (m) => (
                    <span className="font-mono text-xs text-gray-600">{m.hsnCode || '—'}</span>
                  )
                },
                {
                  header: 'Standard UOM',
                  accessor: (m) => (
                    <Badge variant="neutral">{m.uom}</Badge>
                  )
                },
                {
                  header: 'Base Rate / Unit',
                  align: 'right',
                  accessor: (m) => (
                    <span className="font-mono text-xs font-semibold text-navy-900 font-tabular">
                      ₹ {(Number(m.defaultRate) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  )
                },
                {
                  header: 'Reorder Level',
                  align: 'right',
                  accessor: (m) => (
                    <span className="font-mono text-xs text-gray-600 font-tabular">
                      {(Number(m.reorderLevel) || 0).toLocaleString('en-IN')} {m.uom}
                    </span>
                  )
                }
              ]}
            />
          </Card>
        </div>
      )}

      {/* TAB 3: UOM CONVERSION CALCULATOR */}
      {activeTab === 'converter' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-amber-50/80 border border-amber-200/90 rounded-lg p-4 text-xs text-amber-950">
            <h4 className="font-bold flex items-center gap-1.5 text-charcoal-900 mb-1">
              <Calculator className="w-4 h-4 text-gold-dark" />
              Quarry Statutory Standard Unit Invariant
            </h4>
            <p className="text-gray-700 leading-relaxed">
              In stone crushing operations, material quantities are traded across volume (Brass, Cubic Feet / CFT)
              and mass (Metric Tonne / MT). By standard geological density for granite rock aggregate,
              the verified standard conversion ratio is:
            </p>
            <div className="mt-2.5 p-3 bg-white rounded border border-amber-200 font-mono text-xs font-bold text-charcoal-900 flex justify-around shadow-sm">
              <span>1 Brass</span>
              <span className="text-gray-400">=</span>
              <span>100 Cubic Feet (CFT)</span>
              <span className="text-gray-400">=</span>
              <span className="text-gold-dark font-extrabold">4.00 Metric Tonnes (MT)</span>
            </div>
          </div>

          <Card title="Interactive Quarry Conversion Engine" subtitle="Real-time multi-unit bidirectional calculator">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end mb-6">
              <div>
                <Input
                  label="Enter Quantity"
                  type="number"
                  step="0.01"
                  value={convertQuantity}
                  onChange={(e) => {
                    setConvertQuantity(e.target.value);
                    handleConvert(e.target.value, convertFrom);
                  }}
                  prefix={<Calculator className="w-4 h-4 text-gray-400" />}
                />
              </div>

              <div>
                <Select
                  label="From Unit"
                  value={convertFrom}
                  onChange={(e) => {
                    const u = e.target.value as 'BRASS' | 'CFT' | 'MT';
                    setConvertFrom(u);
                    handleConvert(convertQuantity, u);
                  }}
                  options={[
                    { label: 'Brass (Quarry Volume)', value: 'BRASS' },
                    { label: 'Cubic Feet (CFT)', value: 'CFT' },
                    { label: 'Metric Tonne (MT / Weighbridge)', value: 'MT' }
                  ]}
                />
              </div>
            </div>

            {/* Calculated Values */}
            <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg border border-qbgray-border">
              <div className="text-center p-3 bg-white rounded border border-qbgray-border shadow-sm">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                  Volume (Brass)
                </span>
                <p className="text-xl font-bold font-mono text-charcoal-900 mt-1 font-tabular">
                  {convertedBrass}
                </p>
                <span className="text-[10px] text-gray-400">Brass</span>
              </div>

              <div className="text-center p-3 bg-white rounded border border-qbgray-border shadow-sm">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                  Volume (CFT)
                </span>
                <p className="text-xl font-bold font-mono text-charcoal-900 mt-1 font-tabular">
                  {convertedCft}
                </p>
                <span className="text-[10px] text-gray-400">Cubic Feet</span>
              </div>

              <div className="text-center p-3 bg-amber-50/60 rounded border border-gold/40 shadow-sm">
                <span className="text-[11px] font-bold text-gold-dark uppercase tracking-wide">
                  Mass (Weighbridge MT)
                </span>
                <p className="text-xl font-extrabold font-mono text-charcoal-950 mt-1 font-tabular">
                  {convertedMt}
                </p>
                <span className="text-[10px] text-amber-800 font-semibold">Metric Tonnes</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Modal: Add Party */}
      <Modal
        isOpen={showPartyModal}
        onClose={handleClosePartyModal}
        title="Register New Party Master"
        subtitle="Create an official customer, supplier, or transporter entity with statutory compliance"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveParty} className="space-y-4" noValidate>
          {partyFormError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded text-xs flex items-center gap-2 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{partyFormError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input
                ref={nameInputRef}
                label="Party / Business Name"
                required
                value={partyForm.name}
                error={fieldErrors.name}
                onChange={(e) => updateFormField('name', e.target.value)}
                placeholder="e.g. Sri Venkateswara Infra Projects"
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                ref={codeInputRef}
                label="Party Code"
                value={partyForm.partyCode}
                error={fieldErrors.partyCode}
                onChange={(e) => updateFormField('partyCode', e.target.value.toUpperCase())}
                placeholder="e.g. CUST-005 (auto-generated if empty)"
                helperText="Leave empty to auto-generate code"
                disabled={savingParty}
              />
            </div>

            <div>
              <Select
                ref={typeSelectRef}
                label="Party Type"
                required
                value={partyForm.type}
                error={fieldErrors.type}
                onChange={(e) => updateFormField('type', e.target.value as PartyType)}
                options={[
                  { label: 'Customer (Receivables / Debtor)', value: PartyType.CUSTOMER },
                  { label: 'Supplier (Payables / Creditor)', value: PartyType.SUPPLIER },
                  { label: 'Transporter Fleet (Logistics)', value: PartyType.TRANSPORTER }
                ]}
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                ref={gstinInputRef}
                label="GSTIN (15 Alphanumeric Characters)"
                value={partyForm.gstin}
                error={fieldErrors.gstin}
                onChange={(e) => handleGstinChange(e.target.value)}
                placeholder="37AAAAJ1234A1Z5"
                helperText="Optional for unregistered / composition parties"
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                ref={panInputRef}
                label="Permanent Account Number (PAN)"
                value={partyForm.pan}
                error={fieldErrors.pan}
                onChange={(e) => handlePanChange(e.target.value)}
                placeholder="AAAAJ1234A"
                helperText="Auto-extracted from characters 3–12 of GSTIN"
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                ref={phoneInputRef}
                label="Contact Phone Number"
                required
                value={partyForm.phone}
                error={fieldErrors.phone}
                onChange={(e) => updateFormField('phone', e.target.value)}
                placeholder="+91 98480 12345"
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                label="Email Address"
                type="email"
                value={partyForm.email}
                error={fieldErrors.email}
                onChange={(e) => updateFormField('email', e.target.value)}
                placeholder="accounts@example.com"
                disabled={savingParty}
              />
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Billing / Registered Office Address"
                value={partyForm.address}
                error={fieldErrors.address}
                onChange={(e) => updateFormField('address', e.target.value)}
                placeholder="Door No, Street, Industrial Area, City, State, PIN"
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                ref={creditLimitInputRef}
                label="Credit Limit (₹)"
                type="number"
                min="0"
                step="1000"
                value={partyForm.creditLimit}
                error={fieldErrors.creditLimit}
                onChange={(e) => updateFormField('creditLimit', e.target.value)}
                disabled={savingParty}
              />
            </div>

            <div>
              <Input
                ref={creditDaysInputRef}
                label="Credit Period (Days)"
                type="number"
                min="0"
                step="1"
                value={partyForm.creditDays}
                error={fieldErrors.creditDays}
                onChange={(e) => updateFormField('creditDays', e.target.value)}
                disabled={savingParty}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-qbgray-border">
            <span className="text-[11px] text-gray-400">
              {isFormDirty ? '• Unsaved changes' : ''}
            </span>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                type="button"
                onClick={handleClosePartyModal}
                disabled={savingParty}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                loading={savingParty}
                disabled={savingParty}
              >
                Save Party Master
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default MastersView;
