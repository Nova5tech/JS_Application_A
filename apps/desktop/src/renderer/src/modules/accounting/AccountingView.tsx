import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  SlidersHorizontal,
  CreditCard,
  Landmark,
  Trash2,
  Check,
  XCircle
} from 'lucide-react';
import {
  Card,
  Button,
  Badge,
  DataTable,
  Tabs,
  Input,
  Select,
  SearchableSelect,
  Modal,
  PageHeader,
  Column
} from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useCompany } from '../../context/CompanyContext';
import {
  VoucherType,
  VoucherDto,
  BrsSummaryDto,
  BrsRecordDto,
  PaymentMethod,
  ChequeRecordDto,
  ChequeStatus,
  BankAccountMasterDto,
  PartyDto,
  PartyType,
  SalesInvoiceDto,
  PurchaseBillDto
} from '@quarrybooks/shared';

interface LedgerOption {
  id: string;
  code: string;
  name: string;
  groupId: string;
  balanceType: 'DR' | 'CR';
  currentBalance: string;
}

interface JournalLineDraft {
  id: string;
  ledgerId: string;
  debit: string;
  credit: string;
  narration: string;
}

const formatINR = (val: number | string): string => {
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '₹0.00';
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

type AccountingTab = 'receipt' | 'payment' | 'contra' | 'journal' | 'daybook' | 'pdc' | 'brs';

export interface AccountingViewProps {
  initialTab?: AccountingTab;
}

export const AccountingView: React.FC<AccountingViewProps> = ({ initialTab = 'receipt' }) => {
  const { company, activeFY, workingDate } = useCompany();
  const companyId = company?.id || '50000000-0000-0000-0000-000000000001';
  const fyId = activeFY?.id || '60000000-0000-0000-0000-000000000001';
  const defaultDate = workingDate || new Date().toISOString().split('T')[0];

  const [activeTab, setActiveTab] = useState<AccountingTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Master Data
  const [ledgers, setLedgers] = useState<LedgerOption[]>([]);
  const [banks, setBanks] = useState<BankAccountMasterDto[]>([]);
  const [customers, setCustomers] = useState<PartyDto[]>([]);
  const [suppliers, setSuppliers] = useState<PartyDto[]>([]);

  // Vouchers / Day Book
  const [vouchers, setVouchers] = useState<VoucherDto[]>([]);
  const [loadingVouchers, setLoadingVouchers] = useState(false);
  const [voucherSearch, setVoucherSearch] = useState('');
  const [voucherTypeFilter, setVoucherTypeFilter] = useState<string>('ALL');

  // --- MONEY RECEIVED (RECEIPT VOUCHER) ---
  const [rcptDate, setRcptDate] = useState(defaultDate);
  const [rcptCustomerId, setRcptCustomerId] = useState('');
  const [rcptAccountLedgerId, setRcptAccountLedgerId] = useState('');
  const [rcptAmount, setRcptAmount] = useState('');
  const [rcptMethod, setRcptMethod] = useState<PaymentMethod>(PaymentMethod.NEFT);
  const [rcptRefNo, setRcptRefNo] = useState('');
  const [rcptInstrDate, setRcptInstrDate] = useState(defaultDate);
  const [rcptBankName, setRcptBankName] = useState('');
  const [rcptNarration, setRcptNarration] = useState('');
  const [pendingInvoices, setPendingInvoices] = useState<SalesInvoiceDto[]>([]);
  const [invoiceAllocations, setInvoiceAllocations] = useState<Record<string, string>>({});
  const [rcptIdempotencyKey, setRcptIdempotencyKey] = useState(() => crypto.randomUUID());
  const [savingRcpt, setSavingRcpt] = useState(false);

  // --- MONEY PAID (PAYMENT VOUCHER) ---
  const [pmtDate, setPmtDate] = useState(defaultDate);
  const [pmtTargetType, setPmtTargetType] = useState<'SUPPLIER' | 'EXPENSE'>('SUPPLIER');
  const [pmtSupplierId, setPmtSupplierId] = useState('');
  const [pmtExpenseLedgerId, setPmtExpenseLedgerId] = useState('');
  const [pmtAccountLedgerId, setPmtAccountLedgerId] = useState('');
  const [pmtAmount, setPmtAmount] = useState('');
  const [pmtMethod, setPmtMethod] = useState<PaymentMethod>(PaymentMethod.NEFT);
  const [pmtRefNo, setPmtRefNo] = useState('');
  const [pmtInstrDate, setPmtInstrDate] = useState(defaultDate);
  const [pmtBankName, setPmtBankName] = useState('');
  const [pmtNarration, setPmtNarration] = useState('');
  const [pendingBills, setPendingBills] = useState<PurchaseBillDto[]>([]);
  const [billAllocations, setBillAllocations] = useState<Record<string, string>>({});
  const [pmtIdempotencyKey, setPmtIdempotencyKey] = useState(() => crypto.randomUUID());
  const [savingPmt, setSavingPmt] = useState(false);

  // --- TRANSFER MONEY (CONTRA ENTRY) ---
  const [contraDate, setContraDate] = useState(defaultDate);
  const [contraFromLedgerId, setContraFromLedgerId] = useState('');
  const [contraToLedgerId, setContraToLedgerId] = useState('');
  const [contraAmount, setContraAmount] = useState('');
  const [contraRefNo, setContraRefNo] = useState('');
  const [contraNarration, setContraNarration] = useState('');
  const [contraIdempotencyKey, setContraIdempotencyKey] = useState(() => crypto.randomUUID());
  const [savingContra, setSavingContra] = useState(false);

  // --- ACCOUNTING ADJUSTMENT (JOURNAL VOUCHER) ---
  const [jrnlDate, setJrnlDate] = useState(defaultDate);
  const [jrnlRefNo, setJrnlRefNo] = useState('');
  const [jrnlNarration, setJrnlNarration] = useState('');
  const [jrnlLines, setJrnlLines] = useState<JournalLineDraft[]>([
    { id: 'jl-1', ledgerId: '', debit: '', credit: '0.00', narration: '' },
    { id: 'jl-2', ledgerId: '', debit: '0.00', credit: '', narration: '' }
  ]);
  const [jrnlIdempotencyKey, setJrnlIdempotencyKey] = useState(() => crypto.randomUUID());
  const [savingJrnl, setSavingJrnl] = useState(false);

  // --- PDC REGISTER ---
  const [cheques, setCheques] = useState<ChequeRecordDto[]>([]);
  const [loadingCheques, setLoadingCheques] = useState(false);
  const [bounceModalCheque, setBounceModalCheque] = useState<ChequeRecordDto | null>(null);
  const [bounceReason, setBounceReason] = useState('Insufficient Funds');
  const [bounceCharges, setBounceCharges] = useState('250.00');
  const [processingBounce, setProcessingBounce] = useState(false);

  // --- BANK RECONCILIATION (BRS) ---
  const [brsBankLedgerId, setBrsBankLedgerId] = useState('');
  const [brsStartDate, setBrsStartDate] = useState('');
  const [brsEndDate, setBrsEndDate] = useState('');
  const [brsStatementBal, setBrsStatementBal] = useState('');
  const [brsSummary, setBrsSummary] = useState<BrsSummaryDto | null>(null);
  const [loadingBrs, setLoadingBrs] = useState(false);
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);

  // Load Masters
  const loadMasters = useCallback(async () => {
    try {
      const [ledRes, bankRes, partyRes] = await Promise.allSettled([
        apiClient.get<LedgerOption[]>('masters/ledgers', { companyId }),
        apiClient.get<BankAccountMasterDto[]>('masters/ledgers/banks', { companyId }),
        apiClient.get<PartyDto[]>('masters/parties', { companyId })
      ]);

      if (ledRes.status === 'fulfilled' && Array.isArray(ledRes.value)) {
        setLedgers(ledRes.value);
      }
      if (bankRes.status === 'fulfilled' && Array.isArray(bankRes.value)) {
        setBanks(bankRes.value);
        if (bankRes.value.length > 0 && !brsBankLedgerId) {
          setBrsBankLedgerId(bankRes.value[0].ledgerId);
          setRcptAccountLedgerId(bankRes.value[0].ledgerId);
          setPmtAccountLedgerId(bankRes.value[0].ledgerId);
        }
      }
      if (partyRes.status === 'fulfilled' && Array.isArray(partyRes.value)) {
        setCustomers(partyRes.value.filter((p) => p.partyType === PartyType.CUSTOMER));
        setSuppliers(partyRes.value.filter((p) => p.partyType === PartyType.SUPPLIER));
      }
    } catch {
      // Handled by empty state
    }
  }, [companyId, brsBankLedgerId]);

  const fetchVouchers = useCallback(async () => {
    setLoadingVouchers(true);
    try {
      const data = await apiClient.get<VoucherDto[]>('accounting/vouchers', { companyId });
      setVouchers(data || []);
    } catch {
      setVouchers([]);
    } finally {
      setLoadingVouchers(false);
    }
  }, [companyId]);

  const fetchCheques = useCallback(async () => {
    setLoadingCheques(true);
    try {
      const data = await apiClient.get<ChequeRecordDto[]>('accounting/cheques', { companyId });
      setCheques(data || []);
    } catch {
      setCheques([]);
    } finally {
      setLoadingCheques(false);
    }
  }, [companyId]);

  const fetchBrs = useCallback(async () => {
    if (!brsBankLedgerId) return;
    setLoadingBrs(true);
    try {
      const data = await apiClient.get<BrsSummaryDto>('accounting/brs/summary', {
        companyId,
        bankLedgerId: brsBankLedgerId,
        startDate: brsStartDate || undefined,
        endDate: brsEndDate || undefined,
        statementBalance: brsStatementBal || undefined
      });
      setBrsSummary(data);
    } catch {
      setBrsSummary(null);
    } finally {
      setLoadingBrs(false);
    }
  }, [companyId, brsBankLedgerId, brsStartDate, brsEndDate, brsStatementBal]);

  useEffect(() => {
    loadMasters();
  }, [loadMasters]);

  useEffect(() => {
    if (activeTab === 'daybook') fetchVouchers();
    if (activeTab === 'pdc') fetchCheques();
    if (activeTab === 'brs') fetchBrs();
  }, [activeTab, fetchVouchers, fetchCheques, fetchBrs]);

  // Load pending invoices when customer changes on Receipt
  useEffect(() => {
    if (!rcptCustomerId) {
      setPendingInvoices([]);
      setInvoiceAllocations({});
      return;
    }
    apiClient
      .get<SalesInvoiceDto[]>('sales/invoices', { companyId })
      .then((list) => {
        const unpaid = (list || []).filter(
          (inv) => inv.customerPartyId === rcptCustomerId && inv.balanceAmount > 0 && inv.status === 'POSTED'
        );
        setPendingInvoices(unpaid);
        setInvoiceAllocations({});
      })
      .catch(() => setPendingInvoices([]));
  }, [rcptCustomerId, companyId]);

  // Load pending bills when supplier changes on Payment
  useEffect(() => {
    if (pmtTargetType !== 'SUPPLIER' || !pmtSupplierId) {
      setPendingBills([]);
      setBillAllocations({});
      return;
    }
    apiClient
      .get<PurchaseBillDto[]>('purchases/bills', { companyId })
      .then((list) => {
        const unpaid = (list || []).filter(
          (b) => b.supplierPartyId === pmtSupplierId && b.balanceAmount > 0 && b.status === 'POSTED'
        );
        setPendingBills(unpaid);
        setBillAllocations({});
      })
      .catch(() => setPendingBills([]));
  }, [pmtTargetType, pmtSupplierId, companyId]);

  // Cash + Bank ledgers for Receiving / Paying / Contra selectors
  const cashAndBankLedgers = useMemo(
    () =>
      ledgers.filter(
        (l) =>
          l.groupId === '40000000-0000-0000-0000-000000000002' ||
          l.groupId === '40000000-0000-0000-0000-000000000003'
      ),
    [ledgers]
  );

  const expenseLedgers = useMemo(
    () =>
      ledgers.filter(
        (l) =>
          l.groupId === '40000000-0000-0000-0000-000000000013' ||
          l.groupId === '40000000-0000-0000-0000-000000000014' ||
          l.groupId === '40000000-0000-0000-0000-000000000015'
      ),
    [ledgers]
  );

  // Resolve or fallback ledger ID for a Customer/Supplier
  const resolvePartyLedgerId = useCallback(
    (party: PartyDto | undefined, fallbackCode: string): string => {
      if (party?.ledgerId) return party.ledgerId;
      if (party) {
        const byCode = ledgers.find((l) => l.code.toUpperCase() === party.partyCode.toUpperCase());
        if (byCode) return byCode.id;
        const byName = ledgers.find((l) => l.name.toLowerCase() === party.name.toLowerCase());
        if (byName) return byName.id;
      }
      const fallback = ledgers.find((l) => l.code === fallbackCode);
      return fallback?.id || ledgers[0]?.id || '';
    },
    [ledgers]
  );

  // --- RECEIPT CALCULATIONS ---
  const rcptNumAmount = parseFloat(rcptAmount) || 0;
  const rcptAllocatedTotal = useMemo(
    () => Object.values(invoiceAllocations).reduce((sum, v) => sum + (parseFloat(v) || 0), 0),
    [invoiceAllocations]
  );
  const rcptAdvanceAmount = Math.max(0, rcptNumAmount - rcptAllocatedTotal);

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    const customer = customers.find((c) => c.id === rcptCustomerId);
    if (!customer) {
      setStatusMsg({ type: 'error', text: 'Please select a Customer before saving the receipt.' });
      return;
    }
    if (!rcptAccountLedgerId) {
      setStatusMsg({ type: 'error', text: 'Please select the Receiving Bank or Cash account.' });
      return;
    }
    if (rcptNumAmount <= 0) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid Amount Received greater than ₹0.00.' });
      return;
    }
    if (rcptMethod !== PaymentMethod.CASH && !rcptRefNo.trim()) {
      setStatusMsg({
        type: 'error',
        text: `Please enter the ${rcptMethod === PaymentMethod.CHEQUE ? 'Cheque Number' : 'UTR / Reference Number'}.`
      });
      return;
    }
    if (rcptAllocatedTotal > rcptNumAmount + 0.001) {
      setStatusMsg({
        type: 'error',
        text: `Total allocated (${formatINR(rcptAllocatedTotal)}) cannot exceed the received amount (${formatINR(rcptNumAmount)}).`
      });
      return;
    }

    for (const inv of pendingInvoices) {
      const alloc = parseFloat(invoiceAllocations[inv.id] || '0') || 0;
      if (alloc < 0) {
        setStatusMsg({ type: 'error', text: `Allocation for ${inv.invoiceNumber} cannot be negative.` });
        return;
      }
      if (alloc > inv.balanceAmount + 0.001) {
        setStatusMsg({
          type: 'error',
          text: `You entered ${formatINR(alloc)} against invoice ${inv.invoiceNumber} which only has ${formatINR(inv.balanceAmount)} remaining. Reduce the allocation by ${formatINR(alloc - inv.balanceAmount)}.`
        });
        return;
      }
    }

    const partyLedgerId = resolvePartyLedgerId(customer, 'LED-LIAB-CUSTADV');
    const receivingLedger = ledgers.find((l) => l.id === rcptAccountLedgerId);

    setSavingRcpt(true);
    try {
      const voucher = await apiClient.post<VoucherDto>('accounting/vouchers', {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: rcptDate,
        paymentMethod: rcptMethod,
        referenceNo: rcptRefNo.trim() || undefined,
        instrumentDate: rcptInstrDate || undefined,
        partyId: customer.id,
        idempotencyKey: rcptIdempotencyKey,
        narration:
          rcptNarration.trim() ||
          `Money received from ${customer.name} via ${rcptMethod}${rcptRefNo ? ` (${rcptRefNo})` : ''}`,
        chequeDetails:
          rcptMethod === PaymentMethod.CHEQUE
            ? {
                chequeNumber: rcptRefNo.trim(),
                chequeDate: rcptInstrDate,
                dueDate: rcptInstrDate,
                bankName: rcptBankName.trim() || receivingLedger?.name || 'Bank',
                partyName: customer.name
              }
            : undefined,
        lines: [
          {
            ledgerId: rcptAccountLedgerId,
            debit: rcptNumAmount.toFixed(2),
            credit: '0.00',
            narration: `Received into ${receivingLedger?.name || 'Account'}`
          },
          {
            ledgerId: partyLedgerId,
            debit: '0.00',
            credit: rcptNumAmount.toFixed(2),
            narration: `Received from ${customer.name}`
          }
        ]
      });

      const allocEntries = Object.entries(invoiceAllocations)
        .map(([invoiceId, amt]) => ({ invoiceId, amount: parseFloat(amt) || 0 }))
        .filter((a) => a.amount > 0);

      if (allocEntries.length > 0) {
        await apiClient.post('sales/receipts/allocate', {
          companyId,
          receiptVoucherId: voucher.id,
          allocationDate: rcptDate,
          allocations: allocEntries
        });
      }

      setStatusMsg({
        type: 'success',
        text: `Receipt ${voucher.voucherNumber} saved for ${formatINR(rcptNumAmount)} from ${customer.name}${
          rcptAdvanceAmount > 0 && allocEntries.length > 0
            ? ` (${formatINR(rcptAdvanceAmount)} kept as Customer Advance)`
            : ''
        }.`
      });
      setRcptAmount('');
      setRcptRefNo('');
      setRcptNarration('');
      setInvoiceAllocations({});
      setRcptIdempotencyKey(crypto.randomUUID());
      loadMasters();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Could not save receipt. Please check your entries.' });
    } finally {
      setSavingRcpt(false);
    }
  };

  // --- PAYMENT CALCULATIONS ---
  const pmtNumAmount = parseFloat(pmtAmount) || 0;
  const pmtAllocatedTotal = useMemo(
    () => Object.values(billAllocations).reduce((sum, v) => sum + (parseFloat(v) || 0), 0),
    [billAllocations]
  );
  const pmtAdvanceAmount = Math.max(0, pmtNumAmount - pmtAllocatedTotal);

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    const supplier = suppliers.find((s) => s.id === pmtSupplierId);
    if (pmtTargetType === 'SUPPLIER' && !supplier) {
      setStatusMsg({ type: 'error', text: 'Please select a Supplier before saving the payment.' });
      return;
    }
    if (pmtTargetType === 'EXPENSE' && !pmtExpenseLedgerId) {
      setStatusMsg({ type: 'error', text: 'Please select an Expense Head before saving the payment.' });
      return;
    }
    if (!pmtAccountLedgerId) {
      setStatusMsg({ type: 'error', text: 'Please select the Paying Bank or Cash account.' });
      return;
    }
    if (pmtNumAmount <= 0) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid Amount Paid greater than ₹0.00.' });
      return;
    }
    if (pmtMethod !== PaymentMethod.CASH && !pmtRefNo.trim()) {
      setStatusMsg({
        type: 'error',
        text: `Please enter the ${pmtMethod === PaymentMethod.CHEQUE ? 'Cheque Number' : 'UTR / Reference Number'}.`
      });
      return;
    }
    if (pmtTargetType === 'SUPPLIER' && pmtAllocatedTotal > pmtNumAmount + 0.001) {
      setStatusMsg({
        type: 'error',
        text: `Total allocated (${formatINR(pmtAllocatedTotal)}) cannot exceed the paid amount (${formatINR(pmtNumAmount)}).`
      });
      return;
    }

    for (const b of pendingBills) {
      const alloc = parseFloat(billAllocations[b.id] || '0') || 0;
      if (alloc < 0) {
        setStatusMsg({ type: 'error', text: `Allocation for ${b.billNumber} cannot be negative.` });
        return;
      }
      if (alloc > b.balanceAmount + 0.001) {
        setStatusMsg({
          type: 'error',
          text: `You entered ${formatINR(alloc)} against bill ${b.billNumber} which only has ${formatINR(b.balanceAmount)} remaining. Reduce the allocation by ${formatINR(alloc - b.balanceAmount)}.`
        });
        return;
      }
    }

    const targetLedgerId =
      pmtTargetType === 'SUPPLIER'
        ? resolvePartyLedgerId(supplier, 'LED-ASSET-SUPPADV')
        : pmtExpenseLedgerId;
    const payingLedger = ledgers.find((l) => l.id === pmtAccountLedgerId);
    const targetName =
      pmtTargetType === 'SUPPLIER'
        ? supplier!.name
        : expenseLedgers.find((l) => l.id === pmtExpenseLedgerId)?.name || 'Expense';

    setSavingPmt(true);
    try {
      const voucher = await apiClient.post<VoucherDto>('accounting/vouchers', {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.PAYMENT,
        voucherDate: pmtDate,
        paymentMethod: pmtMethod,
        referenceNo: pmtRefNo.trim() || undefined,
        instrumentDate: pmtInstrDate || undefined,
        partyId: supplier?.id,
        idempotencyKey: pmtIdempotencyKey,
        narration:
          pmtNarration.trim() ||
          `Money paid to ${targetName} via ${pmtMethod}${pmtRefNo ? ` (${pmtRefNo})` : ''}`,
        chequeDetails:
          pmtMethod === PaymentMethod.CHEQUE
            ? {
                chequeNumber: pmtRefNo.trim(),
                chequeDate: pmtInstrDate,
                dueDate: pmtInstrDate,
                bankName: pmtBankName.trim() || payingLedger?.name || 'Bank',
                partyName: targetName
              }
            : undefined,
        lines: [
          {
            ledgerId: targetLedgerId,
            debit: pmtNumAmount.toFixed(2),
            credit: '0.00',
            narration: `Paid to ${targetName}`
          },
          {
            ledgerId: pmtAccountLedgerId,
            debit: '0.00',
            credit: pmtNumAmount.toFixed(2),
            narration: `Paid from ${payingLedger?.name || 'Account'}`
          }
        ]
      });

      if (pmtTargetType === 'SUPPLIER') {
        const allocEntries = Object.entries(billAllocations)
          .map(([purchaseBillId, amt]) => ({ purchaseBillId, amount: parseFloat(amt) || 0 }))
          .filter((a) => a.amount > 0);

        if (allocEntries.length > 0) {
          await apiClient.post('purchases/payments/allocate', {
            companyId,
            paymentVoucherId: voucher.id,
            allocationDate: pmtDate,
            allocations: allocEntries
          });
        }
      }

      setStatusMsg({
        type: 'success',
        text: `Payment ${voucher.voucherNumber} saved for ${formatINR(pmtNumAmount)} to ${targetName}.`
      });
      setPmtAmount('');
      setPmtRefNo('');
      setPmtNarration('');
      setBillAllocations({});
      setPmtIdempotencyKey(crypto.randomUUID());
      loadMasters();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Could not save payment. Please check your entries.' });
    } finally {
      setSavingPmt(false);
    }
  };

  // --- CONTRA HANDLER ---
  const handleSaveContra = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const amt = parseFloat(contraAmount) || 0;

    if (!contraFromLedgerId || !contraToLedgerId) {
      setStatusMsg({ type: 'error', text: 'Please select both From Account and To Account.' });
      return;
    }
    if (contraFromLedgerId === contraToLedgerId) {
      setStatusMsg({
        type: 'error',
        text: 'Cannot transfer money to the same account. Choose a different destination account.'
      });
      return;
    }
    if (amt <= 0) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid Transfer Amount greater than ₹0.00.' });
      return;
    }

    const fromL = ledgers.find((l) => l.id === contraFromLedgerId);
    const toL = ledgers.find((l) => l.id === contraToLedgerId);

    setSavingContra(true);
    try {
      const voucher = await apiClient.post<VoucherDto>('accounting/vouchers', {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.CONTRA,
        voucherDate: contraDate,
        referenceNo: contraRefNo.trim() || undefined,
        idempotencyKey: contraIdempotencyKey,
        narration: contraNarration.trim() || `Transfer from ${fromL?.name} to ${toL?.name}`,
        lines: [
          { ledgerId: contraToLedgerId, debit: amt.toFixed(2), credit: '0.00', narration: `Transfer In (${toL?.name})` },
          { ledgerId: contraFromLedgerId, debit: '0.00', credit: amt.toFixed(2), narration: `Transfer Out (${fromL?.name})` }
        ]
      });

      setStatusMsg({
        type: 'success',
        text: `Transfer ${voucher.voucherNumber} saved: ${formatINR(amt)} moved from ${fromL?.name} to ${toL?.name}.`
      });
      setContraAmount('');
      setContraRefNo('');
      setContraNarration('');
      setContraIdempotencyKey(crypto.randomUUID());
      loadMasters();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Transfer failed.' });
    } finally {
      setSavingContra(false);
    }
  };

  // --- JOURNAL HANDLER ---
  const jrnlTotalDebit = useMemo(
    () => jrnlLines.reduce((sum, l) => sum + (parseFloat(l.debit) || 0), 0),
    [jrnlLines]
  );
  const jrnlTotalCredit = useMemo(
    () => jrnlLines.reduce((sum, l) => sum + (parseFloat(l.credit) || 0), 0),
    [jrnlLines]
  );
  const jrnlDiff = Math.abs(jrnlTotalDebit - jrnlTotalCredit);
  const isJrnlBalanced = jrnlDiff < 0.001 && jrnlTotalDebit > 0;

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!isJrnlBalanced) {
      setStatusMsg({
        type: 'error',
        text: `Debit (${formatINR(jrnlTotalDebit)}) and Credit (${formatINR(jrnlTotalCredit)}) do not match. Difference: ${formatINR(jrnlDiff)}.`
      });
      return;
    }

    for (let i = 0; i < jrnlLines.length; i++) {
      if (!jrnlLines[i].ledgerId) {
        setStatusMsg({ type: 'error', text: `Please select an Account Ledger on row ${i + 1}.` });
        return;
      }
    }

    setSavingJrnl(true);
    try {
      const voucher = await apiClient.post<VoucherDto>('accounting/vouchers', {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.JOURNAL,
        voucherDate: jrnlDate,
        referenceNo: jrnlRefNo.trim() || undefined,
        idempotencyKey: jrnlIdempotencyKey,
        narration: jrnlNarration.trim() || 'Accounting Adjustment (Journal Entry)',
        lines: jrnlLines.map((l) => ({
          ledgerId: l.ledgerId,
          debit: (parseFloat(l.debit) || 0).toFixed(2),
          credit: (parseFloat(l.credit) || 0).toFixed(2),
          narration: l.narration || undefined
        }))
      });

      setStatusMsg({
        type: 'success',
        text: `Journal Entry ${voucher.voucherNumber} posted for ${formatINR(jrnlTotalDebit)}.`
      });
      setJrnlLines([
        { id: crypto.randomUUID(), ledgerId: '', debit: '', credit: '0.00', narration: '' },
        { id: crypto.randomUUID(), ledgerId: '', debit: '0.00', credit: '', narration: '' }
      ]);
      setJrnlRefNo('');
      setJrnlNarration('');
      setJrnlIdempotencyKey(crypto.randomUUID());
      loadMasters();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Could not post Journal Entry.' });
    } finally {
      setSavingJrnl(false);
    }
  };

  // --- CHEQUE ACTIONS ---
  const handleUpdateChequeStatus = async (chequeId: string, status: ChequeStatus) => {
    setStatusMsg(null);
    try {
      await apiClient.post(`accounting/cheques/${chequeId}/status`, { status });
      setStatusMsg({ type: 'success', text: `Cheque status updated to ${status}.` });
      fetchCheques();
      loadMasters();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to update cheque status.' });
    }
  };

  const handleConfirmBounce = async () => {
    if (!bounceModalCheque) return;
    setProcessingBounce(true);
    setStatusMsg(null);
    try {
      const res = await apiClient.post<{ cheque: ChequeRecordDto; reversalVoucher: VoucherDto }>(
        `accounting/cheques/${bounceModalCheque.id}/bounce`,
        { reason: bounceReason, bounceCharges }
      );
      setStatusMsg({
        type: 'success',
        text: `Cheque #${bounceModalCheque.chequeNumber} marked Bounced. Reversal voucher ${res.reversalVoucher.voucherNumber} posted.`
      });
      setBounceModalCheque(null);
      fetchCheques();
      loadMasters();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to reverse bounced cheque.' });
    } finally {
      setProcessingBounce(false);
    }
  };

  // --- BRS ACTION ---
  const handleReconcileBrs = async (record: BrsRecordDto) => {
    setReconcilingId(record.id);
    setStatusMsg(null);
    try {
      const today = defaultDate;
      await apiClient.post('accounting/brs/reconcile', {
        voucherId: record.voucherId,
        clearanceDate: today,
        statementDate: today,
        notes: 'Cleared via QuarryBooks BRS'
      });
      setStatusMsg({ type: 'success', text: `Voucher ${record.voucherNumber} matched with bank statement.` });
      fetchBrs();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to match transaction.' });
    } finally {
      setReconcilingId(null);
    }
  };

  const ledgerSelectOptions = useMemo(
    () =>
      ledgers.map((l) => ({
        value: l.id,
        label: l.name,
        sublabel: `${l.code} • Bal: ${formatINR(l.currentBalance)} ${l.balanceType}`
      })),
    [ledgers]
  );

  const customerSelectOptions = useMemo(
    () =>
      customers.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: `${c.partyCode} • Outstanding: ${formatINR(c.currentBalance || 0)}`
      })),
    [customers]
  );

  const supplierSelectOptions = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        sublabel: `${s.partyCode} • Payable: ${formatINR(s.currentBalance || 0)}`
      })),
    [suppliers]
  );

  const filteredVouchers = vouchers.filter((v) => {
    const matchesType = voucherTypeFilter === 'ALL' || v.voucherType === voucherTypeFilter;
    const q = voucherSearch.toLowerCase();
    const matchesSearch =
      !q ||
      v.voucherNumber.toLowerCase().includes(q) ||
      (v.narration && v.narration.toLowerCase().includes(q)) ||
      (v.referenceNo && v.referenceNo.toLowerCase().includes(q));
    return matchesType && matchesSearch;
  });

  const dayBookColumns: Column<VoucherDto>[] = [
    {
      header: 'Date',
      render: (r) => <span className="font-mono text-xs text-gray-700">{r.voucherDate}</span>
    },
    {
      header: 'Voucher No',
      render: (r) => <span className="font-mono font-semibold text-navy-900 text-xs">{r.voucherNumber}</span>
    },
    {
      header: 'Type',
      render: (r) => (
        <Badge
          variant={
            r.voucherType === VoucherType.RECEIPT
              ? 'success'
              : r.voucherType === VoucherType.PAYMENT
              ? 'danger'
              : r.voucherType === VoucherType.CONTRA
              ? 'info'
              : 'neutral'
          }
        >
          {r.voucherType}
        </Badge>
      )
    },
    {
      header: 'Particulars & Narration',
      render: (r) => (
        <div className="text-xs">
          <div className="font-medium text-charcoal-900">{r.narration || '—'}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            {r.lines
              .map((l) => `${l.ledgerName}: ${parseFloat(l.debit) > 0 ? `Dr ${formatINR(l.debit)}` : `Cr ${formatINR(l.credit)}`}`)
              .join('  |  ')}
          </div>
        </div>
      )
    },
    {
      header: 'Amount',
      align: 'right',
      render: (r) => <span className="font-mono font-bold text-charcoal-900 text-xs">{formatINR(r.totalAmount)}</span>
    }
  ];

  const tabs = [
    { id: 'receipt', label: 'Money Received (Receipt)' },
    { id: 'payment', label: 'Money Paid (Payment)' },
    { id: 'contra', label: 'Transfer Money (Contra)' },
    { id: 'journal', label: 'Adjustment (Journal)' },
    { id: 'pdc', label: 'Post-Dated Cheques (PDC)' },
    { id: 'brs', label: 'Match Bank (BRS)' },
    { id: 'daybook', label: 'Day Book' }
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader
        breadcrumbs={[{ label: 'QuarryBooks' }, { label: 'Accounts & Banking' }]}
        title="Bank, Cash & Accounting Entries"
        subtitle="Record money received from customers, money paid to suppliers, bank transfers, cheques, and bank reconciliation."
        actions={
          <Button variant="outline" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadMasters}>
            Refresh Accounts
          </Button>
        }
      />

      {statusMsg && (
        <div
          className={`flex items-center justify-between gap-2 p-3 rounded-lg border text-xs font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button onClick={() => setStatusMsg(null)} className="text-gray-500 hover:text-gray-700">
            ×
          </button>
        </div>
      )}

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(id) => {
          setStatusMsg(null);
          setActiveTab(id as AccountingTab);
        }}
      />

      {/* 1. MONEY RECEIVED — RECEIPT VOUCHER */}
      {activeTab === 'receipt' && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-1">
            <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-charcoal-900">Record Money Received — Receipt Voucher</h3>
          </div>
          <p className="text-xs text-gray-500 mb-5">
            Use this screen when a customer pays you by bank transfer, UPI, cheque, or cash.
          </p>

          <form onSubmit={handleSaveReceipt} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Receipt Date *" type="date" value={rcptDate} onChange={(e) => setRcptDate(e.target.value)} required />
              <SearchableSelect
                label="Customer *"
                placeholder="Search customer..."
                options={customerSelectOptions}
                value={rcptCustomerId}
                onChange={setRcptCustomerId}
              />
              <Select
                label="Receiving Account (Bank / Cash) *"
                value={rcptAccountLedgerId}
                onChange={(e) => setRcptAccountLedgerId(e.target.value)}
                options={[
                  { value: '', label: 'Select Bank or Cash account...' },
                  ...cashAndBankLedgers.map((l) => ({
                    value: l.id,
                    label: `${l.name} (${formatINR(l.currentBalance)})`
                  }))
                ]}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input
                label="Amount Received (₹) *"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 50000.00"
                value={rcptAmount}
                onChange={(e) => setRcptAmount(e.target.value)}
                required
              />
              <Select
                label="Payment Method *"
                value={rcptMethod}
                onChange={(e) => setRcptMethod(e.target.value as PaymentMethod)}
                options={[
                  { value: PaymentMethod.NEFT, label: 'NEFT' },
                  { value: PaymentMethod.RTGS, label: 'RTGS' },
                  { value: PaymentMethod.UPI, label: 'UPI' },
                  { value: PaymentMethod.CHEQUE, label: 'Cheque / PDC' },
                  { value: PaymentMethod.CASH, label: 'Cash' }
                ]}
              />
              <Input
                label={rcptMethod === PaymentMethod.CHEQUE ? 'Cheque Number *' : 'Reference / UTR No'}
                placeholder={rcptMethod === PaymentMethod.CHEQUE ? 'e.g. 004512' : 'e.g. UTR82910394'}
                value={rcptRefNo}
                onChange={(e) => setRcptRefNo(e.target.value)}
              />
              <Input
                label={rcptMethod === PaymentMethod.CHEQUE ? 'Cheque Date *' : 'Instrument Date'}
                type="date"
                value={rcptInstrDate}
                onChange={(e) => setRcptInstrDate(e.target.value)}
              />
            </div>

            {rcptMethod === PaymentMethod.CHEQUE && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Drawer Bank Name"
                  placeholder="e.g. State Bank of India"
                  value={rcptBankName}
                  onChange={(e) => setRcptBankName(e.target.value)}
                />
              </div>
            )}

            {/* Bill-wise Allocation Grid */}
            {rcptCustomerId && (
              <div className="border border-qbgray-border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2.5 border-b border-qbgray-border flex items-center justify-between">
                  <span className="text-xs font-bold text-charcoal-900">
                    Pending Customer Invoices (Bill-by-Bill Adjustment)
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Enter how much of this receipt settles each invoice
                  </span>
                </div>
                {pendingInvoices.length === 0 ? (
                  <div className="p-4 text-xs text-gray-500">
                    No unpaid invoices found for this customer. The full amount will be recorded as Customer Advance / On-Account.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50/70 text-gray-600 border-b border-qbgray-border">
                        <tr>
                          <th className="px-3 py-2 text-left">Invoice No</th>
                          <th className="px-3 py-2 text-left">Date</th>
                          <th className="px-3 py-2 text-left">Due Date</th>
                          <th className="px-3 py-2 text-right">Original</th>
                          <th className="px-3 py-2 text-right">Paid</th>
                          <th className="px-3 py-2 text-right">Remaining</th>
                          <th className="px-3 py-2 text-right w-40">Current Allocation (₹)</th>
                          <th className="px-3 py-2 text-right">Balance After</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-qbgray-border">
                        {pendingInvoices.map((inv) => {
                          const alloc = parseFloat(invoiceAllocations[inv.id] || '0') || 0;
                          const after = Math.max(0, inv.balanceAmount - alloc);
                          return (
                            <tr key={inv.id} className="hover:bg-gray-50/50">
                              <td className="px-3 py-2 font-mono font-semibold text-navy-900">{inv.invoiceNumber}</td>
                              <td className="px-3 py-2 font-mono">{inv.invoiceDate}</td>
                              <td className="px-3 py-2 font-mono">{inv.dueDate}</td>
                              <td className="px-3 py-2 text-right font-mono">{formatINR(inv.grandTotal)}</td>
                              <td className="px-3 py-2 text-right font-mono text-gray-500">{formatINR(inv.paidAmount)}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-red-600">{formatINR(inv.balanceAmount)}</td>
                              <td className="px-3 py-2 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  max={inv.balanceAmount}
                                  placeholder="0.00"
                                  className="w-full px-2 py-1 text-right font-mono border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                                  value={invoiceAllocations[inv.id] || ''}
                                  onChange={(e) =>
                                    setInvoiceAllocations((prev) => ({ ...prev, [inv.id]: e.target.value }))
                                  }
                                />
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-emerald-700">{formatINR(after)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-blue-50/60 px-4 py-2.5 border-t border-qbgray-border flex flex-wrap gap-6 text-xs">
                  <div>
                    <span className="text-gray-600">Total Received: </span>
                    <strong className="font-mono text-charcoal-900">{formatINR(rcptNumAmount)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-600">Total Allocated to Bills: </span>
                    <strong className="font-mono text-blue-700">{formatINR(rcptAllocatedTotal)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-600">Advance / On-Account: </span>
                    <strong className="font-mono text-emerald-700">{formatINR(rcptAdvanceAmount)}</strong>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Narration / Notes"
              placeholder="e.g. Received part payment against 20mm aggregate supply"
              value={rcptNarration}
              onChange={(e) => setRcptNarration(e.target.value)}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={savingRcpt} icon={<Check className="w-4 h-4" />}>
                {savingRcpt ? 'Saving Receipt...' : 'Save Receipt'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 2. MONEY PAID — PAYMENT VOUCHER */}
      {activeTab === 'payment' && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-1">
            <ArrowUpRight className="w-5 h-5 text-red-600" />
            <h3 className="text-base font-bold text-charcoal-900">Record Money Paid — Payment Voucher</h3>
          </div>
          <p className="text-xs text-gray-500 mb-5">
            Use this screen when you pay a supplier bill or pay an operating expense (diesel, power, repairs, hire).
          </p>

          <form onSubmit={handleSavePayment} className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-gray-700">Payment For:</span>
              <Button
                type="button"
                size="sm"
                variant={pmtTargetType === 'SUPPLIER' ? 'primary' : 'outline'}
                onClick={() => setPmtTargetType('SUPPLIER')}
              >
                Supplier Bill
              </Button>
              <Button
                type="button"
                size="sm"
                variant={pmtTargetType === 'EXPENSE' ? 'primary' : 'outline'}
                onClick={() => setPmtTargetType('EXPENSE')}
              >
                Direct / Operating Expense
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Payment Date *" type="date" value={pmtDate} onChange={(e) => setPmtDate(e.target.value)} required />
              {pmtTargetType === 'SUPPLIER' ? (
                <SearchableSelect
                  label="Supplier *"
                  placeholder="Search supplier..."
                  options={supplierSelectOptions}
                  value={pmtSupplierId}
                  onChange={setPmtSupplierId}
                />
              ) : (
                <Select
                  label="Expense Head *"
                  value={pmtExpenseLedgerId}
                  onChange={(e) => setPmtExpenseLedgerId(e.target.value)}
                  options={[
                    { value: '', label: 'Select expense ledger...' },
                    ...expenseLedgers.map((l) => ({ value: l.id, label: l.name }))
                  ]}
                />
              )}
              <Select
                label="Paying Account (Bank / Cash) *"
                value={pmtAccountLedgerId}
                onChange={(e) => setPmtAccountLedgerId(e.target.value)}
                options={[
                  { value: '', label: 'Select Bank or Cash account...' },
                  ...cashAndBankLedgers.map((l) => ({
                    value: l.id,
                    label: `${l.name} (${formatINR(l.currentBalance)})`
                  }))
                ]}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input
                label="Amount Paid (₹) *"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 25000.00"
                value={pmtAmount}
                onChange={(e) => setPmtAmount(e.target.value)}
                required
              />
              <Select
                label="Payment Method *"
                value={pmtMethod}
                onChange={(e) => setPmtMethod(e.target.value as PaymentMethod)}
                options={[
                  { value: PaymentMethod.NEFT, label: 'NEFT' },
                  { value: PaymentMethod.RTGS, label: 'RTGS' },
                  { value: PaymentMethod.UPI, label: 'UPI' },
                  { value: PaymentMethod.CHEQUE, label: 'Cheque / PDC' },
                  { value: PaymentMethod.CASH, label: 'Cash' }
                ]}
              />
              <Input
                label={pmtMethod === PaymentMethod.CHEQUE ? 'Cheque Number *' : 'Reference / UTR No'}
                placeholder={pmtMethod === PaymentMethod.CHEQUE ? 'e.g. 004599' : 'e.g. UTR91827364'}
                value={pmtRefNo}
                onChange={(e) => setPmtRefNo(e.target.value)}
              />
              <Input
                label={pmtMethod === PaymentMethod.CHEQUE ? 'Cheque Date *' : 'Instrument Date'}
                type="date"
                value={pmtInstrDate}
                onChange={(e) => setPmtInstrDate(e.target.value)}
              />
            </div>

            {pmtMethod === PaymentMethod.CHEQUE && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Issuing Bank Name"
                  placeholder="e.g. HDFC Bank"
                  value={pmtBankName}
                  onChange={(e) => setPmtBankName(e.target.value)}
                />
              </div>
            )}

            {pmtTargetType === 'SUPPLIER' && pmtSupplierId && (
              <div className="border border-qbgray-border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2.5 border-b border-qbgray-border flex items-center justify-between">
                  <span className="text-xs font-bold text-charcoal-900">
                    Pending Supplier Bills (Bill-by-Bill Adjustment)
                  </span>
                  <span className="text-[11px] text-gray-500">Enter payment allocation against each bill</span>
                </div>
                {pendingBills.length === 0 ? (
                  <div className="p-4 text-xs text-gray-500">
                    No unpaid bills found for this supplier. The full amount will be recorded as Supplier Advance.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50/70 text-gray-600 border-b border-qbgray-border">
                        <tr>
                          <th className="px-3 py-2 text-left">Bill No</th>
                          <th className="px-3 py-2 text-left">Date</th>
                          <th className="px-3 py-2 text-left">Due Date</th>
                          <th className="px-3 py-2 text-right">Original</th>
                          <th className="px-3 py-2 text-right">Paid</th>
                          <th className="px-3 py-2 text-right">Remaining</th>
                          <th className="px-3 py-2 text-right w-40">Current Allocation (₹)</th>
                          <th className="px-3 py-2 text-right">Balance After</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-qbgray-border">
                        {pendingBills.map((b) => {
                          const alloc = parseFloat(billAllocations[b.id] || '0') || 0;
                          const after = Math.max(0, b.balanceAmount - alloc);
                          return (
                            <tr key={b.id} className="hover:bg-gray-50/50">
                              <td className="px-3 py-2 font-mono font-semibold text-navy-900">{b.billNumber}</td>
                              <td className="px-3 py-2 font-mono">{b.billDate}</td>
                              <td className="px-3 py-2 font-mono">{b.dueDate}</td>
                              <td className="px-3 py-2 text-right font-mono">{formatINR(b.grandTotal)}</td>
                              <td className="px-3 py-2 text-right font-mono text-gray-500">{formatINR(b.paidAmount)}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-red-600">{formatINR(b.balanceAmount)}</td>
                              <td className="px-3 py-2 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  max={b.balanceAmount}
                                  placeholder="0.00"
                                  className="w-full px-2 py-1 text-right font-mono border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                                  value={billAllocations[b.id] || ''}
                                  onChange={(e) =>
                                    setBillAllocations((prev) => ({ ...prev, [b.id]: e.target.value }))
                                  }
                                />
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-emerald-700">{formatINR(after)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-blue-50/60 px-4 py-2.5 border-t border-qbgray-border flex flex-wrap gap-6 text-xs">
                  <div>
                    <span className="text-gray-600">Total Paid: </span>
                    <strong className="font-mono text-charcoal-900">{formatINR(pmtNumAmount)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-600">Total Allocated to Bills: </span>
                    <strong className="font-mono text-blue-700">{formatINR(pmtAllocatedTotal)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-600">Supplier Advance: </span>
                    <strong className="font-mono text-emerald-700">{formatINR(pmtAdvanceAmount)}</strong>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Narration / Notes"
              placeholder="e.g. Paid diesel tanker bill or crusher repair charges"
              value={pmtNarration}
              onChange={(e) => setPmtNarration(e.target.value)}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={savingPmt} icon={<Check className="w-4 h-4" />}>
                {savingPmt ? 'Saving Payment...' : 'Save Payment'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 3. TRANSFER MONEY — CONTRA ENTRY */}
      {activeTab === 'contra' && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-1">
            <ArrowRightLeft className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-charcoal-900">Transfer Money — Contra Entry</h3>
          </div>
          <p className="text-xs text-gray-500 mb-5">
            Move money between your own Bank accounts and Cash-in-Hand (Bank to Bank, Bank to Cash, or Cash to Bank).
          </p>

          <form onSubmit={handleSaveContra} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Transfer Date *" type="date" value={contraDate} onChange={(e) => setContraDate(e.target.value)} required />
              <Select
                label="From Account (Money Goes Out) *"
                value={contraFromLedgerId}
                onChange={(e) => setContraFromLedgerId(e.target.value)}
                options={[
                  { value: '', label: 'Select source account...' },
                  ...cashAndBankLedgers.map((l) => ({
                    value: l.id,
                    label: `${l.name} (${formatINR(l.currentBalance)})`
                  }))
                ]}
              />
              <Select
                label="To Account (Money Comes In) *"
                value={contraToLedgerId}
                onChange={(e) => setContraToLedgerId(e.target.value)}
                options={[
                  { value: '', label: 'Select destination account...' },
                  ...cashAndBankLedgers.map((l) => ({
                    value: l.id,
                    label: `${l.name} (${formatINR(l.currentBalance)})`
                  }))
                ]}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Transfer Amount (₹) *"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 10000.00"
                value={contraAmount}
                onChange={(e) => setContraAmount(e.target.value)}
                required
              />
              <Input
                label="Reference / Slip No"
                placeholder="e.g. NEFT / Cash Withdrawal Slip"
                value={contraRefNo}
                onChange={(e) => setContraRefNo(e.target.value)}
              />
              <Input
                label="Description"
                placeholder="e.g. Cash withdrawn for quarry petty expenses"
                value={contraNarration}
                onChange={(e) => setContraNarration(e.target.value)}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={savingContra} icon={<ArrowRightLeft className="w-4 h-4" />}>
                {savingContra ? 'Transferring...' : 'Save Transfer'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 4. ACCOUNTING ADJUSTMENT — JOURNAL VOUCHER */}
      {activeTab === 'journal' && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-1">
            <SlidersHorizontal className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-charcoal-900">Accounting Adjustment — Journal Voucher</h3>
          </div>
          <p className="text-xs text-gray-500 mb-5">
            Record non-cash accounting adjustments (e.g., depreciation, round-off, interest, or party balance adjustments). Total Debits must equal Total Credits.
          </p>

          <form onSubmit={handleSaveJournal} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Journal Date *" type="date" value={jrnlDate} onChange={(e) => setJrnlDate(e.target.value)} required />
              <Input label="Reference No" placeholder="e.g. ADJ-001" value={jrnlRefNo} onChange={(e) => setJrnlRefNo(e.target.value)} />
              <Input label="Narration *" placeholder="Reason for adjustment" value={jrnlNarration} onChange={(e) => setJrnlNarration(e.target.value)} required />
            </div>

            <div className="border border-qbgray-border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 border-b border-qbgray-border text-gray-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Account Ledger *</th>
                    <th className="px-3 py-2 text-right w-36">Debit (₹)</th>
                    <th className="px-3 py-2 text-right w-36">Credit (₹)</th>
                    <th className="px-3 py-2 text-left">Line Note</th>
                    <th className="px-3 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-qbgray-border">
                  {jrnlLines.map((line, idx) => (
                    <tr key={line.id}>
                      <td className="px-3 py-2 min-w-[260px]">
                        <SearchableSelect
                          placeholder="Select ledger..."
                          options={ledgerSelectOptions}
                          value={line.ledgerId}
                          onChange={(val) =>
                            setJrnlLines((prev) => prev.map((r, i) => (i === idx ? { ...r, ledgerId: val } : r)))
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="w-full px-2 py-1.5 text-right font-mono border border-gray-300 rounded"
                          value={line.debit}
                          onChange={(e) =>
                            setJrnlLines((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, debit: e.target.value, credit: parseFloat(e.target.value) > 0 ? '0.00' : r.credit } : r
                              )
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="w-full px-2 py-1.5 text-right font-mono border border-gray-300 rounded"
                          value={line.credit}
                          onChange={(e) =>
                            setJrnlLines((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, credit: e.target.value, debit: parseFloat(e.target.value) > 0 ? '0.00' : r.debit } : r
                              )
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          placeholder="Optional note"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded"
                          value={line.narration}
                          onChange={(e) =>
                            setJrnlLines((prev) => prev.map((r, i) => (i === idx ? { ...r, narration: e.target.value } : r)))
                          }
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {jrnlLines.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setJrnlLines((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-gray-50 px-4 py-2.5 border-t border-qbgray-border flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() =>
                    setJrnlLines((prev) => [
                      ...prev,
                      { id: crypto.randomUUID(), ledgerId: '', debit: '0.00', credit: '0.00', narration: '' }
                    ])
                  }
                >
                  Add Line
                </Button>
                <div className="flex items-center gap-6 text-xs font-mono">
                  <span>
                    Total Debit: <strong>{formatINR(jrnlTotalDebit)}</strong>
                  </span>
                  <span>
                    Total Credit: <strong>{formatINR(jrnlTotalCredit)}</strong>
                  </span>
                  <span className={isJrnlBalanced ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                    Difference: {formatINR(jrnlDiff)} {isJrnlBalanced ? '(Balanced)' : '(Must be ₹0.00)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={!isJrnlBalanced || savingJrnl} icon={<Check className="w-4 h-4" />}>
                {savingJrnl ? 'Posting...' : 'Post Journal Entry'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 5. POST-DATED CHEQUES (PDC) REGISTER */}
      {activeTab === 'pdc' && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-charcoal-900">Post-Dated Cheques (PDC) Register</h3>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Track cheques received or issued, mark them deposited/cleared, or reverse bounced cheques safely.
              </p>
            </div>
            <Button variant="outline" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={fetchCheques}>
              Refresh
            </Button>
          </div>

          {loadingCheques ? (
            <div className="py-8 text-center text-xs text-gray-500">Loading cheque register...</div>
          ) : cheques.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-500">
              No cheques recorded yet. When you record a Receipt or Payment using Cheque / PDC, it will appear here automatically.
            </div>
          ) : (
            <div className="overflow-x-auto border border-qbgray-border rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 border-b border-qbgray-border text-gray-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Cheque No</th>
                    <th className="px-3 py-2 text-left">Party</th>
                    <th className="px-3 py-2 text-left">Bank</th>
                    <th className="px-3 py-2 text-left">Cheque Date</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                    <th className="px-3 py-2 text-center">Status</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-qbgray-border">
                  {cheques.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50/50">
                      <td className="px-3 py-2.5 font-mono font-semibold text-navy-900">{c.chequeNumber}</td>
                      <td className="px-3 py-2.5 font-medium">{c.partyName}</td>
                      <td className="px-3 py-2.5 text-gray-600">{c.bankName}</td>
                      <td className="px-3 py-2.5 font-mono">{c.chequeDate}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold">{formatINR(c.amount)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <Badge
                          variant={
                            c.status === ChequeStatus.CLEARED
                              ? 'success'
                              : c.status === ChequeStatus.BOUNCED
                              ? 'danger'
                              : c.status === ChequeStatus.DEPOSITED
                              ? 'info'
                              : 'warning'
                          }
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-1.5">
                        {c.status === ChequeStatus.PENDING && (
                          <Button size="sm" variant="outline" onClick={() => handleUpdateChequeStatus(c.id, ChequeStatus.DEPOSITED)}>
                            Deposit
                          </Button>
                        )}
                        {(c.status === ChequeStatus.PENDING || c.status === ChequeStatus.DEPOSITED) && (
                          <>
                            <Button size="sm" variant="primary" onClick={() => handleUpdateChequeStatus(c.id, ChequeStatus.CLEARED)}>
                              Clear
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              icon={<XCircle className="w-3.5 h-3.5 text-red-600" />}
                              onClick={() => setBounceModalCheque(c)}
                            >
                              Bounce
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* 6. MATCH BANK TRANSACTIONS — BANK RECONCILIATION (BRS) */}
      {activeTab === 'brs' && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Landmark className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-charcoal-900">Match Bank Transactions — Bank Reconciliation Statement (BRS)</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <Select
                label="Bank Account *"
                value={brsBankLedgerId}
                onChange={(e) => setBrsBankLedgerId(e.target.value)}
                options={banks.map((b) => ({ value: b.ledgerId, label: `${b.bankName} — ${b.accountName}` }))}
              />
              <Input label="From Date" type="date" value={brsStartDate} onChange={(e) => setBrsStartDate(e.target.value)} />
              <Input label="To Date" type="date" value={brsEndDate} onChange={(e) => setBrsEndDate(e.target.value)} />
              <Input
                label="Bank Statement Balance (₹)"
                type="number"
                step="0.01"
                placeholder="Enter passbook closing bal"
                value={brsStatementBal}
                onChange={(e) => setBrsStatementBal(e.target.value)}
              />
              <Button variant="primary" size="sm" onClick={fetchBrs} icon={<RefreshCw className="w-3.5 h-3.5" />}>
                Load BRS
              </Button>
            </div>
          </Card>

          {brsSummary && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Card className="p-3">
                <div className="text-[11px] text-gray-500">Book Balance</div>
                <div className="text-sm font-bold font-mono text-charcoal-900 mt-0.5">{formatINR(brsSummary.bookBalance)}</div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-gray-500">Deposits Pending Clearance</div>
                <div className="text-sm font-bold font-mono text-amber-600 mt-0.5">{formatINR(brsSummary.unclearedDeposits)}</div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-gray-500">Outstanding Cheques</div>
                <div className="text-sm font-bold font-mono text-red-600 mt-0.5">{formatINR(brsSummary.outstandingCheques)}</div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-gray-500">Bank Statement Balance</div>
                <div className="text-sm font-bold font-mono text-blue-700 mt-0.5">{formatINR(brsSummary.bankStatementBalance)}</div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-gray-500">Reconciliation Difference</div>
                <div
                  className={`text-sm font-bold font-mono mt-0.5 ${
                    Math.abs(parseFloat(brsSummary.reconciliationDifference)) < 0.01 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {formatINR(brsSummary.reconciliationDifference)}
                </div>
              </Card>
            </div>
          )}

          <Card className="p-0 overflow-hidden">
            <DataTable<BrsRecordDto>
              columns={[
                { header: 'Date', render: (r) => <span className="font-mono text-xs">{r.voucherDate}</span> },
                { header: 'Voucher No', render: (r) => <span className="font-mono font-semibold text-xs text-navy-900">{r.voucherNumber}</span> },
                { header: 'Particulars', render: (r) => <span className="text-xs">{r.particulars}</span> },
                { header: 'Amount', align: 'right', render: (r) => <span className="font-mono font-bold text-xs">{formatINR(r.amount)}</span> },
                {
                  header: 'Status',
                  render: (r) =>
                    r.isReconciled ? (
                      <Badge variant="success">Cleared ({r.clearanceDate})</Badge>
                    ) : (
                      <Badge variant="warning">Pending Clearance</Badge>
                    )
                },
                {
                  header: 'Action',
                  align: 'right',
                  render: (r) =>
                    !r.isReconciled ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={reconcilingId === r.id}
                        onClick={() => handleReconcileBrs(r)}
                      >
                        {reconcilingId === r.id ? 'Matching...' : 'Mark Cleared'}
                      </Button>
                    ) : (
                      <span className="text-[11px] text-gray-400">Reconciled</span>
                    )
                }
              ]}
              data={brsSummary?.records || []}
              keyExtractor={(r) => r.id}
              isLoading={loadingBrs}
              emptyMessage="No bank transactions found for this account."
            />
          </Card>
        </div>
      )}

      {/* 7. DAY BOOK */}
      {activeTab === 'daybook' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search voucher no, ref, narration..."
                  value={voucherSearch}
                  onChange={(e) => setVoucherSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-gray-300 rounded-md"
                />
              </div>
              <Select
                value={voucherTypeFilter}
                onChange={(e) => setVoucherTypeFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Voucher Types' },
                  { value: VoucherType.RECEIPT, label: 'Receipts' },
                  { value: VoucherType.PAYMENT, label: 'Payments' },
                  { value: VoucherType.CONTRA, label: 'Contra Transfers' },
                  { value: VoucherType.JOURNAL, label: 'Journals' },
                  { value: VoucherType.SALES, label: 'Sales' },
                  { value: VoucherType.PURCHASE, label: 'Purchases' }
                ]}
              />
            </div>
            <Button variant="outline" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={fetchVouchers}>
              Refresh Day Book
            </Button>
          </div>

          <Card className="p-0 overflow-hidden">
            <DataTable<VoucherDto>
              columns={dayBookColumns}
              data={filteredVouchers}
              keyExtractor={(r) => r.id}
              isLoading={loadingVouchers}
              emptyMessage="No vouchers recorded yet."
            />
          </Card>
        </div>
      )}

      {/* CHEQUE BOUNCE MODAL */}
      <Modal
        isOpen={Boolean(bounceModalCheque)}
        onClose={() => setBounceModalCheque(null)}
        title="Record Cheque Bounce & Reverse Entry"
        maxWidth="md"
      >
        {bounceModalCheque && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-900">
              <strong>Warning:</strong> Marking Cheque #{bounceModalCheque.chequeNumber} ({formatINR(bounceModalCheque.amount)}) as Bounced will automatically post a reversal journal voucher and restore the party balance.
            </div>
            <Input
              label="Bounce Reason *"
              value={bounceReason}
              onChange={(e) => setBounceReason(e.target.value)}
              required
            />
            <Input
              label="Bank Bounce Charges (₹)"
              type="number"
              step="0.01"
              value={bounceCharges}
              onChange={(e) => setBounceCharges(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setBounceModalCheque(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" disabled={processingBounce} onClick={handleConfirmBounce}>
                {processingBounce ? 'Reversing...' : 'Confirm Bounce & Reverse'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
export default AccountingView;
