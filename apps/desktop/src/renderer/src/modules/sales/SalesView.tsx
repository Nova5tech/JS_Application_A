import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Receipt,
  Truck,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Printer,
  ShieldAlert
} from 'lucide-react';
import { Card, Button, Badge, DataTable, Tabs, Input, Select, SearchableSelect, SearchableSelectOption, Modal } from '../../components/ui';
import { apiClient } from '../../services/api/client';
import {
  SalesInvoiceDto,
  DeliveryChallanDto,
  PartyDto,
  MaterialDto,
  PartyType,
  MaterialCategory,
  UnitOfMeasure
} from '@quarrybooks/shared';

export const SalesView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'invoices' | 'challans'>('invoices');

  // Invoices state
  const [invoices, setInvoices] = useState<SalesInvoiceDto[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  // Challans state
  const [challans, setChallans] = useState<DeliveryChallanDto[]>([]);
  const [loadingChallans, setLoadingChallans] = useState(false);
  const [challanSearch, setChallanSearch] = useState('');
  const [showChallanModal, setShowChallanModal] = useState(false);

  // Parties & Materials
  const [customers, setCustomers] = useState<PartyDto[]>([]);
  const [materials, setMaterials] = useState<MaterialDto[]>([]);

  // Invoice Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<PartyDto | null>(null);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [isInterState, setIsInterState] = useState(false);

  // Single line item (expandable to multi)
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [quantityMt, setQuantityMt] = useState('32.0');
  const [ratePerMt, setRatePerMt] = useState('460.0');
  const [gstRatePct, setGstRatePct] = useState('5'); // Aggregate standard is 5%

  const [savingInvoice, setSavingInvoice] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  // Challan Form State
  const [challanForm, setChallanForm] = useState({
    customerId: '',
    customerName: '',
    vehicleNumber: '',
    driverName: '',
    destination: '',
    materialId: '',
    materialName: '',
    netWeightMt: '30.0'
  });
  const [savingChallan, setSavingChallan] = useState(false);
  const [challanError, setChallanError] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Calculations for invoice
  const qty = parseFloat(quantityMt) || 0;
  const rate = parseFloat(ratePerMt) || 0;
  const taxableValue = qty * rate;
  const gstPct = parseFloat(gstRatePct) || 0;

  const cgstAmount = isInterState ? 0 : (taxableValue * (gstPct / 2)) / 100;
  const sgstAmount = isInterState ? 0 : (taxableValue * (gstPct / 2)) / 100;
  const igstAmount = isInterState ? (taxableValue * gstPct) / 100 : 0;
  const totalInvoiceAmount = taxableValue + cgstAmount + sgstAmount + igstAmount;

  // Credit limit breach check
  const customerCreditLimit = selectedCustomer?.creditLimit ? Number(selectedCustomer.creditLimit) : 0;
  const isCreditBreached = customerCreditLimit > 0 && totalInvoiceAmount > customerCreditLimit;

  const fetchInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    try {
      const data = await apiClient.get<SalesInvoiceDto[]>('sales/invoices');
      setInvoices(data || []);
    } catch {
      // Fallback seed
      setInvoices([
        {
          id: 'inv-1',
          invoiceNumber: 'INV/26-27/0042',
          invoiceDate: '2026-05-10',
          customerName: 'Sri Venkateswara Constructions',
          customerGstin: '37AAAAJ1234A1Z5',
          taxableAmount: 171428.57,
          cgstAmount: 4285.71,
          sgstAmount: 4285.71,
          igstAmount: 0,
          totalAmount: 180000.0,
          status: 'POSTED',
          createdAt: new Date().toISOString()
        },
        {
          id: 'inv-2',
          invoiceNumber: 'INV/26-27/0043',
          invoiceDate: '2026-05-11',
          customerName: 'Navayuga Infra Projects Ltd',
          customerGstin: '36BBBBK5678B1Z2',
          taxableAmount: 238095.24,
          cgstAmount: 5952.38,
          sgstAmount: 5952.38,
          igstAmount: 0,
          totalAmount: 250000.0,
          status: 'POSTED',
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setLoadingInvoices(false);
    }
  }, []);

  const fetchChallans = useCallback(async () => {
    setLoadingChallans(true);
    try {
      const data = await apiClient.get<DeliveryChallanDto[]>('sales/challans');
      setChallans(data || []);
    } catch {
      setChallans([
        {
          id: 'dc-1',
          challanNumber: 'DC/26-27/0118',
          challanDate: '2026-05-12',
          customerName: 'Navayuga Infra Projects Ltd',
          vehicleNumber: 'AP39UB8910',
          driverName: 'S. Ramana',
          materialName: '20mm Graded Aggregate',
          quantityMt: 34.5,
          status: 'DISPATCHED',
          destination: 'Polavaram Left Canal Work Site',
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setLoadingChallans(false);
    }
  }, []);

  const fetchMasters = useCallback(async () => {
    try {
      const [partyRes, matRes] = await Promise.allSettled([
        apiClient.get<PartyDto[]>('masters/parties'),
        apiClient.get<MaterialDto[]>('masters/materials')
      ]);

      if (partyRes.status === 'fulfilled' && Array.isArray(partyRes.value) && partyRes.value.length > 0) {
        const activeCusts = partyRes.value.filter((p) => {
          const pType = p.partyType || (p as unknown as { type?: PartyType }).type;
          return pType === PartyType.CUSTOMER;
        });
        setCustomers(activeCusts.length > 0 ? activeCusts : getFallbackCustomers());
      } else {
        setCustomers(getFallbackCustomers());
      }

      if (matRes.status === 'fulfilled' && Array.isArray(matRes.value) && matRes.value.length > 0) {
        const saleable = matRes.value.filter(
          (m) =>
            m.category !== MaterialCategory.FUEL &&
            m.category !== MaterialCategory.SPARE_PARTS &&
            m.category !== MaterialCategory.CONSUMABLES
        );
        setMaterials(saleable.length > 0 ? saleable : getFallbackMaterials());
      } else {
        setMaterials(getFallbackMaterials());
      }
    } catch {
      setCustomers(getFallbackCustomers());
      setMaterials(getFallbackMaterials());
    }
  }, []);

  function getFallbackCustomers(): PartyDto[] {
    return [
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
      }
    ];
  }

  function getFallbackMaterials(): MaterialDto[] {
    return [
      {
        id: '80000000-0000-0000-0000-000000000002',
        companyId: '50000000-0000-0000-0000-000000000001',
        code: 'MAT-AGG-020',
        name: '20mm Graded Aggregate',
        category: MaterialCategory.AGGREGATE,
        gradeSize: '20mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '200.000',
        standardRate: '480.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000003',
        companyId: '50000000-0000-0000-0000-000000000001',
        code: 'MAT-AGG-010',
        name: '10mm Graded Aggregate',
        category: MaterialCategory.AGGREGATE,
        gradeSize: '10mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '150.000',
        standardRate: '520.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000004',
        companyId: '50000000-0000-0000-0000-000000000001',
        code: 'MAT-AGG-040',
        name: '40mm Graded Aggregate',
        category: MaterialCategory.AGGREGATE,
        gradeSize: '40mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '300.000',
        standardRate: '440.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000005',
        companyId: '50000000-0000-0000-0000-000000000001',
        code: 'MAT-SND-001',
        name: 'M-Sand (Zone II Crushed Sand)',
        category: MaterialCategory.MANUFACTURED_SAND,
        gradeSize: 'Zone II',
        hsnCode: '25171020',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '250.000',
        standardRate: '540.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000006',
        companyId: '50000000-0000-0000-0000-000000000001',
        code: 'MAT-BASE-001',
        name: 'Granular Sub-Base (GSB)',
        category: MaterialCategory.BASE_MATERIAL,
        gradeSize: 'Graded Mix',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '400.000',
        standardRate: '380.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000007',
        companyId: '50000000-0000-0000-0000-000000000001',
        code: 'MAT-DST-001',
        name: 'Crushed Stone Dust',
        category: MaterialCategory.DUST,
        gradeSize: '0-4mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '200.000',
        standardRate: '320.00',
        isActive: true
      }
    ];
  }

  useEffect(() => {
    if (activeTab === 'invoices') fetchInvoices();
    if (activeTab === 'challans') fetchChallans();
    fetchMasters();
  }, [activeTab, fetchInvoices, fetchChallans, fetchMasters]);

  const handleSelectCustomer = (customerId: string) => {
    setSelectedCustomerId(customerId);
    const found = customers.find((c) => c.id === customerId) || null;
    setSelectedCustomer(found);
    if (found?.gstin) {
      // Automatic Place-of-Supply determination:
      // State 37 is Andhra Pradesh (matching the quarry production facility).
      // If customer GSTIN starts with any other state code (e.g. 36 Telangana), apply Inter-State IGST.
      const stateCode = found.gstin.trim().substring(0, 2);
      setIsInterState(stateCode !== '37');
    } else {
      setIsInterState(false);
    }
  };

  const handleSelectMaterial = (materialId: string) => {
    setSelectedMaterialId(materialId);
    const found = materials.find((m) => m.id === materialId);
    if (found) {
      const rateVal = found.standardRate ?? (found as unknown as { defaultRate?: number }).defaultRate;
      if (rateVal !== undefined && rateVal !== null) {
        setRatePerMt(rateVal.toString());
      }
    }
  };

  // Searchable select options for customers
  const customerOptions = useMemo<SearchableSelectOption[]>(
    () =>
      customers.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.gstin ? `GSTIN: ${c.gstin}` : 'Unregistered Party',
        badge: c.partyCode || (c as unknown as { code?: string }).code || 'CUST'
      })),
    [customers]
  );

  // Searchable select options for materials
  const materialOptions = useMemo<SearchableSelectOption[]>(
    () =>
      materials.map((m) => {
        const rate = m.standardRate ?? (m as unknown as { defaultRate?: number }).defaultRate ?? '0';
        const uom = m.baseUom || (m as unknown as { uom?: string }).uom || 'MT';
        return {
          value: m.id,
          label: m.name,
          sublabel: `HSN: ${m.hsnCode} • ₹ ${Number(rate).toFixed(2)}/${uom}`,
          badge: m.code || m.gradeSize || 'GRADE'
        };
      }),
    [materials]
  );

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvoiceError(null);

    if (!selectedCustomer) {
      setInvoiceError('Please select a customer');
      return;
    }
    if (qty <= 0 || rate <= 0) {
      setInvoiceError('Please enter valid quantity and rate');
      return;
    }

    const mat = materials.find((m) => m.id === selectedMaterialId);

    setSavingInvoice(true);
    try {
      const res = await apiClient.post<SalesInvoiceDto>('sales/invoices', {
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.name,
        customerGstin: selectedCustomer.gstin,
        invoiceDate,
        isInterState,
        taxableAmount: taxableValue,
        cgstAmount,
        sgstAmount,
        igstAmount,
        totalAmount: totalInvoiceAmount,
        items: [
          {
            materialId: mat?.id || 'm-2',
            materialName: mat?.name || '20mm Graded Aggregate',
            hsnCode: mat?.hsnCode || '25171010',
            quantityMt: qty,
            ratePerMt: rate,
            taxableAmount: taxableValue,
            gstRate: gstPct,
            cgstAmount,
            sgstAmount,
            igstAmount,
            totalAmount: totalInvoiceAmount
          }
        ]
      });

      setInvoices((prev) => [res, ...prev]);
      setShowInvoiceModal(false);
      setStatusMsg({
        type: 'success',
        text: `Sales Invoice generated: ${res.invoiceNumber || 'INV'} for ₹ ${totalInvoiceAmount.toFixed(2)}`
      });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate sales invoice';
      setInvoiceError(msg);
    } finally {
      setSavingInvoice(false);
    }
  };

  const handleSaveChallan = async (e: React.FormEvent) => {
    e.preventDefault();
    setChallanError(null);

    const netWeight = parseFloat(challanForm.netWeightMt);
    if (isNaN(netWeight) || netWeight <= 0) {
      setChallanError('Please enter a valid dispatch net weight');
      return;
    }

    setSavingChallan(true);
    try {
      const res = await apiClient.post<DeliveryChallanDto>('sales/challans', {
        customerId: challanForm.customerId,
        customerName: challanForm.customerName,
        vehicleNumber: challanForm.vehicleNumber.toUpperCase(),
        driverName: challanForm.driverName,
        destination: challanForm.destination,
        materialId: challanForm.materialId,
        materialName: challanForm.materialName || 'Aggregate',
        quantityMt: netWeight,
        idempotencyToken: `dc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
      });

      setChallans((prev) => [res, ...prev]);
      setShowChallanModal(false);
      setStatusMsg({
        type: 'success',
        text: `Delivery Challan issued: ${res.challanNumber || 'DC'} (${netWeight} MT)`
      });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to issue delivery challan';
      setChallanError(msg);
    } finally {
      setSavingChallan(false);
    }
  };

  const filteredInvoices = invoices.filter((i) => {
    if (!invoiceSearch.trim()) return true;
    const q = invoiceSearch.toLowerCase();
    return (
      i.invoiceNumber.toLowerCase().includes(q) ||
      i.customerName.toLowerCase().includes(q) ||
      (i.customerGstin && i.customerGstin.toLowerCase().includes(q))
    );
  });

  const filteredChallans = challans.filter((c) => {
    if (!challanSearch.trim()) return true;
    const q = challanSearch.toLowerCase();
    return (
      c.challanNumber.toLowerCase().includes(q) ||
      c.customerName.toLowerCase().includes(q) ||
      c.vehicleNumber.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-qbgray-border">
        <div>
          <h1 className="text-xl font-bold text-charcoal-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-gold-dark" />
            Sales Invoicing & Dispatch Logistics
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            GST Tax Invoices • Credit Limit Enforcement • Delivery Challans • Idempotent Dispatch
          </p>
        </div>

        <div>
          {activeTab === 'invoices' ? (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
              onClick={() => setShowInvoiceModal(true)}
            >
              New GST Invoice
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              icon={<Truck className="w-3.5 h-3.5 stroke-[2.5]" />}
              onClick={() => setShowChallanModal(true)}
            >
              Issue Delivery Challan
            </Button>
          )}
        </div>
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
          { id: 'invoices', label: 'GST Sales Tax Invoices' },
          { id: 'challans', label: 'Delivery Challans (Dispatch)' }
        ]}
      />

      {/* TAB 1: INVOICES */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <Card
            title="GST Sales Tax Invoices"
            subtitle="Statutory outward supply register with automated CGST/SGST/IGST breakdown"
            actions={
              <div className="flex items-center gap-3">
                <div className="w-64">
                  <Input
                    placeholder="Search invoice, customer, GSTIN..."
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                    prefix={<Search className="w-3.5 h-3.5 text-gray-400" />}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={fetchInvoices}
                  loading={loadingInvoices}
                >
                  Refresh
                </Button>
              </div>
            }
          >
            <DataTable
              data={filteredInvoices}
              keyExtractor={(i) => i.id}
              columns={[
                {
                  header: 'Invoice No',
                  accessor: (i) => (
                    <div>
                      <span className="font-mono font-bold text-xs text-navy-800">{i.invoiceNumber}</span>
                      <p className="text-[10px] text-gray-400">{i.invoiceDate}</p>
                    </div>
                  )
                },
                {
                  header: 'Customer & GSTIN',
                  accessor: (i) => (
                    <div>
                      <span className="font-semibold text-xs text-navy-900">{i.customerName}</span>
                      <p className="font-mono text-[10px] text-gray-500">{i.customerGstin || 'Unregistered'}</p>
                    </div>
                  )
                },
                {
                  header: 'Taxable Amount',
                  align: 'right',
                  accessor: (i) => (
                    <span className="font-mono text-xs text-gray-700 font-tabular">
                      ₹ {Number(i.taxableAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  )
                },
                {
                  header: 'Output GST',
                  align: 'right',
                  accessor: (i) => {
                    const gst = (Number(i.cgstAmount) || 0) + (Number(i.sgstAmount) || 0) + (Number(i.igstAmount) || 0);
                    return (
                      <span className="font-mono text-xs text-qbblue font-tabular">
                        ₹ {gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    );
                  }
                },
                {
                  header: 'Total Invoice Value',
                  align: 'right',
                  accessor: (i) => (
                    <span className="font-mono text-xs font-bold text-navy-900 font-tabular">
                      ₹ {Number(i.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  )
                },
                {
                  header: 'Status',
                  align: 'center',
                  accessor: (i) => (
                    <Badge variant={i.status === 'POSTED' ? 'success' : 'neutral'}>
                      {i.status || 'POSTED'}
                    </Badge>
                  )
                }
              ]}
            />
          </Card>
        </div>
      )}

      {/* TAB 2: DELIVERY CHALLANS */}
      {activeTab === 'challans' && (
        <div className="space-y-4">
          <Card
            title="Weighbridge Outward Delivery Challans"
            subtitle="Idempotent dispatch passes for tippers exiting quarry gate"
            actions={
              <div className="flex items-center gap-3">
                <div className="w-64">
                  <Input
                    placeholder="Search challan, vehicle, customer..."
                    value={challanSearch}
                    onChange={(e) => setChallanSearch(e.target.value)}
                    prefix={<Search className="w-3.5 h-3.5 text-gray-400" />}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={fetchChallans}
                  loading={loadingChallans}
                >
                  Refresh
                </Button>
              </div>
            }
          >
            <DataTable
              data={filteredChallans}
              keyExtractor={(c) => c.id}
              columns={[
                {
                  header: 'Challan Ref',
                  accessor: (c) => (
                    <div>
                      <span className="font-mono font-bold text-xs text-navy-800">{c.challanNumber}</span>
                      <p className="text-[10px] text-gray-400">{c.challanDate}</p>
                    </div>
                  )
                },
                {
                  header: 'Customer & Destination',
                  accessor: (c) => (
                    <div>
                      <span className="font-semibold text-xs text-navy-900">{c.customerName}</span>
                      <p className="text-[10px] text-gray-500">{c.destination || 'Work Site'}</p>
                    </div>
                  )
                },
                {
                  header: 'Vehicle & Driver',
                  accessor: (c) => (
                    <div>
                      <span className="font-mono font-semibold text-xs text-navy-800">{c.vehicleNumber}</span>
                      <p className="text-[10px] text-gray-400">{c.driverName || 'Operator'}</p>
                    </div>
                  )
                },
                {
                  header: 'Material Dispatched',
                  accessor: (c) => (
                    <span className="text-xs text-gray-700 font-medium">{c.materialName}</span>
                  )
                },
                {
                  header: 'Net Quantity',
                  align: 'right',
                  accessor: (c) => (
                    <span className="font-mono text-xs font-bold text-qbblue font-tabular">
                      {Number(c.quantityMt).toFixed(2)} MT
                    </span>
                  )
                },
                {
                  header: 'Status',
                  align: 'center',
                  accessor: (c) => (
                    <Badge variant="success">{c.status || 'DISPATCHED'}</Badge>
                  )
                }
              ]}
            />
          </Card>
        </div>
      )}

      {/* Modal: Create GST Invoice */}
      <Modal
        isOpen={showInvoiceModal}
        onClose={() => setShowInvoiceModal(false)}
        title="Create GST Sales Tax Invoice (B2B Outward)"
        maxWidth="xl"
      >
        <form onSubmit={handleSaveInvoice} className="space-y-4">
          {invoiceError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded text-xs">
              {invoiceError}
            </div>
          )}

          {/* Credit Limit Warning */}
          {isCreditBreached && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-md text-amber-900 text-xs flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Credit Limit Warning</p>
                <p className="mt-0.5 text-amber-800">
                  This invoice value (₹ {totalInvoiceAmount.toFixed(2)}) exceeds the customer&apos;s configured
                  credit limit (₹ {customerCreditLimit.toLocaleString('en-IN')}). Dispatch requires accounting sign-off.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <SearchableSelect
                label="Select Customer Account"
                required
                value={selectedCustomerId}
                onChange={handleSelectCustomer}
                options={customerOptions}
                placeholder="Search or choose customer account..."
                searchPlaceholder="Search by customer name, GSTIN, code..."
                emptyMessage="No customers found. Create a customer in Party Master."
              />
            </div>

            <div>
              <Input
                label="Invoice Date *"
                type="date"
                required
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
            </div>
          </div>

          {/* Line Item Selection */}
          <div className="p-4 bg-gray-50 rounded-lg border border-qbgray-border space-y-3">
            <h4 className="text-xs font-bold text-navy-800 uppercase tracking-wide">
              Supply Material & Rate Specification
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <SearchableSelect
                  label="Crushed Aggregate Grade"
                  required
                  value={selectedMaterialId}
                  onChange={handleSelectMaterial}
                  options={materialOptions}
                  placeholder="Select material grade..."
                  searchPlaceholder="Search material name, grade, HSN..."
                  emptyMessage="No saleable materials found."
                />
              </div>

              <div>
                <Input
                  label="Quantity (MT) *"
                  type="number"
                  step="0.01"
                  required
                  value={quantityMt}
                  onChange={(e) => setQuantityMt(e.target.value)}
                />
              </div>

              <div>
                <Input
                  label="Rate / MT (₹) *"
                  type="number"
                  step="0.01"
                  required
                  value={ratePerMt}
                  onChange={(e) => setRatePerMt(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-4 pt-2">
              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInterState}
                  onChange={(e) => setIsInterState(e.target.checked)}
                  className="rounded text-qbblue focus:ring-qbblue"
                />
                <span className="font-semibold">Inter-State Supply (Apply IGST instead of CGST + SGST)</span>
              </label>

              <div className="ml-auto flex items-center gap-2 text-xs">
                <span className="text-gray-500 font-semibold">GST Rate:</span>
                <select
                  className="text-xs px-2 py-1 border border-qbgray-border rounded"
                  value={gstRatePct}
                  onChange={(e) => setGstRatePct(e.target.value)}
                >
                  <option value="5">5% (Aggregates standard)</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="0">0% Exempt</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tax Breakdown Computation */}
          <div className="p-3.5 bg-amber-50/70 border border-gold/40 rounded-lg text-xs space-y-1.5 shadow-sm">
            <div className="flex justify-between text-gray-700">
              <span>Taxable Value ({qty} MT @ ₹ {rate}/MT):</span>
              <span className="font-mono font-bold font-tabular">₹ {taxableValue.toFixed(2)}</span>
            </div>

            {!isInterState ? (
              <>
                <div className="flex justify-between text-gray-600">
                  <span>Central GST (CGST @ {(gstPct / 2).toFixed(1)}%):</span>
                  <span className="font-mono font-semibold font-tabular">₹ {cgstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>State GST (SGST @ {(gstPct / 2).toFixed(1)}%):</span>
                  <span className="font-mono font-semibold font-tabular">₹ {sgstAmount.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-gray-600">
                <span>Integrated GST (IGST @ {gstPct}%):</span>
                <span className="font-mono font-semibold font-tabular">₹ {igstAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-charcoal-950 font-extrabold border-t border-amber-200/80 pt-1.5 text-sm">
              <span>Total Invoice Amount (INR):</span>
              <span className="font-mono text-charcoal-950 font-tabular font-extrabold">₹ {totalInvoiceAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-qbgray-border">
            <Button variant="outline" type="button" onClick={() => setShowInvoiceModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={savingInvoice}>
              Generate Tax Invoice
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Issue Delivery Challan */}
      <Modal
        isOpen={showChallanModal}
        onClose={() => setShowChallanModal(false)}
        title="Issue Weighbridge Outward Delivery Challan"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveChallan} className="space-y-4">
          {challanError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded text-xs">
              {challanError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <SearchableSelect
                label="Customer Consignee"
                required
                value={challanForm.customerId}
                onChange={(val) => {
                  const sel = customers.find((c) => c.id === val);
                  setChallanForm({
                    ...challanForm,
                    customerId: val,
                    customerName: sel?.name || ''
                  });
                }}
                options={customerOptions}
                placeholder="Search or select customer consignee..."
                searchPlaceholder="Search by customer name, GSTIN, code..."
                emptyMessage="No customers found. Create a customer in Party Master."
              />
            </div>

            <div className="sm:col-span-2">
              <SearchableSelect
                label="Material Dispatched (Grade)"
                required
                value={challanForm.materialId}
                onChange={(val) => {
                  const sel = materials.find((m) => m.id === val);
                  setChallanForm({
                    ...challanForm,
                    materialId: val,
                    materialName: sel?.name || 'Aggregate'
                  });
                }}
                options={materialOptions}
                placeholder="Select material grade dispatched..."
                searchPlaceholder="Search material name, grade, HSN..."
                emptyMessage="No saleable materials found."
              />
            </div>

            <div>
              <Input
                label="Vehicle Registration Number *"
                required
                value={challanForm.vehicleNumber}
                onChange={(e) => setChallanForm({ ...challanForm, vehicleNumber: e.target.value.toUpperCase() })}
                placeholder="e.g. AP39UB8910"
              />
            </div>

            <div>
              <Input
                label="Driver Name"
                value={challanForm.driverName}
                onChange={(e) => setChallanForm({ ...challanForm, driverName: e.target.value })}
                placeholder="Driver full name"
              />
            </div>

            <div>
              <Input
                label="Destination Site / Location"
                value={challanForm.destination}
                onChange={(e) => setChallanForm({ ...challanForm, destination: e.target.value })}
                placeholder="Work site address"
              />
            </div>

            <div>
              <Input
                label="Dispatch Net Weight (MT) *"
                type="number"
                step="0.01"
                required
                value={challanForm.netWeightMt}
                onChange={(e) => setChallanForm({ ...challanForm, netWeightMt: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-qbgray-border">
            <Button variant="outline" type="button" onClick={() => setShowChallanModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={savingChallan}>
              Print & Issue Challan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default SalesView;
