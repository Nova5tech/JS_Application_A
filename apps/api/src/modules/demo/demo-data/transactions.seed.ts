import {
  ChequeStatus,
  PaymentMethod,
  VoucherType
} from '@quarrybooks/shared';
import { SalesService } from '../../sales/sales.service';
import { PurchasesService } from '../../purchases/purchases.service';
import { AccountingService } from '../../accounting/accounting.service';
import { InventoryService } from '../../inventory/inventory.service';
import { AccountsService } from '../../masters/accounts.service';
import { getKolkataToday, shiftIsoDays } from '../demo-date.util';
import { SeededMastersContext } from './masters.seed';

const DEMO_USER = { id: '10000000-0000-0000-0000-000000000001', username: 'demo-seeder' };

export async function seedDemoTransactions(
  ctx: SeededMastersContext,
  salesService: SalesService,
  purchasesService: PurchasesService,
  accountingService: AccountingService,
  inventoryService: InventoryService,
  accountsService: AccountsService
): Promise<void> {
  const today = getKolkataToday();
  const { companyId, fyId, customers, suppliers, materialsByKey, bankLedgerIds, cashLedgerId, expenseLedgerIds, vehicleNumbers } = ctx;

  const sbiLedgerId = bankLedgerIds[0] || '90000000-0000-0000-0000-000000000002';
  const hdfcLedgerId = bankLedgerIds[1] || '90000000-0000-0000-0000-000000000008';
  const iciciLedgerId = bankLedgerIds[2] || sbiLedgerId;

  const allLedgers = await accountsService.getAllLedgers(companyId);
  const debtorLedgerId = allLedgers.find((l) => l.groupId === '40000000-0000-0000-0000-000000000004')?.id || sbiLedgerId;
  const creditorLedgerId = allLedgers.find((l) => l.groupId === '40000000-0000-0000-0000-000000000008')?.id || sbiLedgerId;
  const capitalLedgerId = allLedgers.find((l) => l.code === 'LED-CAP-JETTY')?.id || '90000000-0000-0000-0000-000000000003';

  // Balanced Opening Capital Infusion for ICICI Bank (₹3,20,000) so Trial Balance stays ₹0.00 diff
  await accountingService.postVoucher(
    {
      companyId,
      financialYearId: fyId,
      voucherType: VoucherType.JOURNAL,
      voucherDate: shiftIsoDays(today, -95),
      narration: 'Partner capital contribution to ICICI Current A/c',
      referenceNo: 'CAP-ICICI-01',
      idempotencyKey: 'demo-cap-icici-01',
      lines: [
        { ledgerId: iciciLedgerId, debit: '320000.00', credit: '0.00' },
        { ledgerId: capitalLedgerId, debit: '0.00', credit: '320000.00' }
      ]
    },
    DEMO_USER.id
  );

  // =========================================================================
  // 1. INVENTORY: 22 RAW MATERIAL INWARD SLIPS + DIESEL + SPARES
  // =========================================================================
  const supplierBoulder = suppliers.find((s) => s.name.includes('Durga')) || suppliers[0];
  const supplierFuel = suppliers.find((s) => s.name.includes('Krishna Fuels')) || suppliers[1] || suppliers[0];

  for (let i = 0; i < 20; i++) {
    const d = shiftIsoDays(today, -(29 - i));
    const netMt = 1200 + (i % 5) * 150;
    const tareMt = 12.5;
    await inventoryService.createInwardSlip(
      {
        companyId,
        inwardDate: d,
        vehicleNumber: vehicleNumbers[i % vehicleNumbers.length],
        driverName: 'Ramesh Babu',
        supplierPartyId: supplierBoulder.id,
        supplierName: supplierBoulder.name,
        quarryPitSource: `East Face Bench ${(i % 3) + 1}`,
        materialId: materialsByKey.boulders.id,
        materialName: materialsByKey.boulders.name,
        grossWeightMt: tareMt + netMt,
        tareWeightMt: tareMt,
        royaltyPermitNumber: `AP-DMG-2026-${1001 + i}`
      },
      DEMO_USER
    );
  }

  // Diesel inward (6,500 L) & Spares inward
  await inventoryService.createInwardSlip(
    {
      companyId,
      inwardDate: shiftIsoDays(today, -5),
      vehicleNumber: vehicleNumbers[0],
      driverName: 'Suresh Naidu',
      supplierPartyId: supplierFuel.id,
      supplierName: supplierFuel.name,
      quarryPitSource: 'Tanker Delivery',
      materialId: materialsByKey.diesel.id,
      materialName: materialsByKey.diesel.name,
      grossWeightMt: 6500,
      tareWeightMt: 0
    },
    DEMO_USER
  );

  // =========================================================================
  // 2. PRODUCTION: 30 DAYS OF CRUSHING RUNS (Today = 1,284 t, Stock ~12,800 t)
  // =========================================================================
  for (let daysAgo = 29; daysAgo >= 1; daysAgo--) {
    const runDate = shiftIsoDays(today, -daysAgo);
    const baseInput = 520 + (daysAgo % 4) * 20;
    await inventoryService.createProductionRun(
      {
        companyId,
        runDate,
        shift: daysAgo % 2 === 0 ? 'Day' : 'Night',
        crusherUnit: 'Primary Jaw + Cone 250 TPH',
        rawMaterialId: materialsByKey.boulders.id,
        rawMaterialConsumedMt: baseInput,
        machineHours: 8.5,
        outputs: [
          { materialId: materialsByKey.agg6.id, materialName: materialsByKey.agg6.name, gradeSize: '6mm', quantityProducedMt: 70 },
          { materialId: materialsByKey.agg10.id, materialName: materialsByKey.agg10.name, gradeSize: '10mm', quantityProducedMt: 85 },
          { materialId: materialsByKey.agg20.id, materialName: materialsByKey.agg20.name, gradeSize: '20mm', quantityProducedMt: 135 },
          { materialId: materialsByKey.agg40.id, materialName: materialsByKey.agg40.name, gradeSize: '40mm', quantityProducedMt: 75 },
          { materialId: materialsByKey.msand.id, materialName: materialsByKey.msand.name, gradeSize: 'M-Sand', quantityProducedMt: 80 },
          { materialId: materialsByKey.dust.id, materialName: materialsByKey.dust.name, gradeSize: 'Dust', quantityProducedMt: 55 }
        ]
      },
      DEMO_USER
    );
  }

  // Today's Production Run: Exact 1,284 t breakdown
  await inventoryService.createProductionRun(
    {
      companyId,
      runDate: today,
      shift: 'Day',
      crusherUnit: 'Primary Jaw + Cone 250 TPH',
      rawMaterialId: materialsByKey.boulders.id,
      rawMaterialConsumedMt: 1320,
      machineHours: 10.5,
      outputs: [
        { materialId: materialsByKey.agg6.id, materialName: materialsByKey.agg6.name, gradeSize: '6mm', quantityProducedMt: 180 },
        { materialId: materialsByKey.agg10.id, materialName: materialsByKey.agg10.name, gradeSize: '10mm', quantityProducedMt: 220 },
        { materialId: materialsByKey.agg20.id, materialName: materialsByKey.agg20.name, gradeSize: '20mm', quantityProducedMt: 350 },
        { materialId: materialsByKey.agg40.id, materialName: materialsByKey.agg40.name, gradeSize: '40mm', quantityProducedMt: 190 },
        { materialId: materialsByKey.msand.id, materialName: materialsByKey.msand.name, gradeSize: 'M-Sand', quantityProducedMt: 210 },
        { materialId: materialsByKey.dust.id, materialName: materialsByKey.dust.name, gradeSize: 'Dust', quantityProducedMt: 134 }
      ]
    },
    DEMO_USER
  );

  // =========================================================================
  // 3. SALES INVOICES (52 invoices) & DELIVERY CHALLANS (30 challans)
  // =========================================================================
  const findCustomer = (substr: string) =>
    customers.find((c) => c.name.toLowerCase().includes(substr.toLowerCase())) || customers[0];

  const custSriRama = findCustomer('Sri Rama Traders');
  const custSai = findCustomer('Sai Constructions');
  const custLakshmi = findCustomer('Lakshmi Infrastructure');

  const createdInvoices: Array<{ id: string; grandTotal: number; customerId: string; date: string }> = [];

  // 3a. Specific Alert Invoices (Overdue, Due Tomorrow, Credit Limit Exceeded)
  // Sri Rama Traders: ₹1,80,400 overdue (19 days old, 15-day credit terms -> 4 days overdue)
  const invSriRama = await salesService.createSalesInvoice(
    {
      companyId,
      invoiceDate: shiftIsoDays(today, -19),
      customerPartyId: custSriRama.id,
      customerName: custSriRama.name,
      customerGstin: custSriRama.gstin,
      vehicleNumber: vehicleNumbers[1],
      driverName: 'Venkatesh Rao',
      destinationSite: custSriRama.deliverySite,
      creditDays: 15,
      freightCharges: 2800,
      loadingCharges: 1200,
      lines: [
        {
          materialId: materialsByKey.agg20.id,
          materialName: materialsByKey.agg20.name,
          hsnCode: materialsByKey.agg20.hsnCode,
          quantity: 350,
          uom: 'Tonne',
          unitRate: 480,
          gstRatePercent: 5
        }
      ],
      idempotencyKey: 'demo-inv-alert-srirama'
    },
    DEMO_USER
  );
  createdInvoices.push({ id: invSriRama.id, grandTotal: invSriRama.grandTotal, customerId: custSriRama.id, date: invSriRama.invoiceDate });

  // Sai Constructions: ₹72,000 due tomorrow (29 days old, 30-day credit terms)
  const invSai = await salesService.createSalesInvoice(
    {
      companyId,
      invoiceDate: shiftIsoDays(today, -29),
      customerPartyId: custSai.id,
      customerName: custSai.name,
      customerGstin: custSai.gstin,
      vehicleNumber: vehicleNumbers[2],
      driverName: 'Nageswara Rao',
      destinationSite: custSai.deliverySite,
      creditDays: 30,
      lines: [
        {
          materialId: materialsByKey.agg10.id,
          materialName: materialsByKey.agg10.name,
          hsnCode: materialsByKey.agg10.hsnCode,
          quantity: 132,
          uom: 'Tonne',
          unitRate: 519.48,
          gstRatePercent: 5
        }
      ],
      idempotencyKey: 'demo-inv-alert-sai'
    },
    DEMO_USER
  );
  createdInvoices.push({ id: invSai.id, grandTotal: invSai.grandTotal, customerId: custSai.id, date: invSai.invoiceDate });

  // Lakshmi Infrastructure: Exceeds ₹2,50,000 credit limit by ~₹55,000
  const invLakshmi = await salesService.createSalesInvoice(
    {
      companyId,
      invoiceDate: shiftIsoDays(today, -35),
      customerPartyId: custLakshmi.id,
      customerName: custLakshmi.name,
      customerGstin: custLakshmi.gstin,
      vehicleNumber: vehicleNumbers[3],
      driverName: 'Prakash Reddy',
      destinationSite: custLakshmi.deliverySite,
      creditDays: 20,
      lines: [
        {
          materialId: materialsByKey.msand.id,
          materialName: materialsByKey.msand.name,
          hsnCode: materialsByKey.msand.hsnCode,
          quantity: 520,
          uom: 'Tonne',
          unitRate: 558.61,
          gstRatePercent: 5
        }
      ],
      idempotencyKey: 'demo-inv-alert-lakshmi'
    },
    DEMO_USER
  );
  createdInvoices.push({ id: invLakshmi.id, grandTotal: invLakshmi.grandTotal, customerId: custLakshmi.id, date: invLakshmi.invoiceDate });

  // 3b. 45 Historical Invoices across 95 days (covering 0-30, 31-60, 61-90, 90+ ageing)
  const ageSchedule = [
    95, 92, 85, 78, 70, 65, 58, 52, 46, 41,
    37, 33, 28, 26, 24, 22, 20, 18, 16, 15,
    14, 13, 12, 11, 10, 9, 8, 7, 6, 6,
    5, 5, 4, 4, 3, 3, 2, 2, 2, 1,
    1, 1, 1, 1, 1
  ];
  const gradePool = [
    materialsByKey.agg20,
    materialsByKey.agg10,
    materialsByKey.msand,
    materialsByKey.agg40,
    materialsByKey.agg6,
    materialsByKey.dust
  ];

  for (let i = 0; i < ageSchedule.length; i++) {
    const cust = customers[(i + 3) % customers.length];
    const mat = gradePool[i % gradePool.length];
    const invDate = shiftIsoDays(today, -ageSchedule[i]);
    const qty = 65 + (i % 6) * 25;
    const inv = await salesService.createSalesInvoice(
      {
        companyId,
        invoiceDate: invDate,
        customerPartyId: cust.id,
        customerName: cust.name,
        customerGstin: cust.gstin,
        vehicleNumber: vehicleNumbers[i % vehicleNumbers.length],
        driverName: 'Ramesh Babu',
        destinationSite: cust.deliverySite || 'Quarry Site Delivery',
        creditDays: cust.creditDays || 30,
        freightCharges: i % 3 === 0 ? 1500 : 0,
        lines: [
          {
            materialId: mat.id,
            materialName: mat.name,
            hsnCode: mat.hsnCode,
            quantity: qty,
            uom: mat.uom,
            unitRate: mat.rate,
            gstRatePercent: 5
          }
        ],
        idempotencyKey: `demo-inv-hist-${i}`
      },
      DEMO_USER
    );
    createdInvoices.push({ id: inv.id, grandTotal: inv.grandTotal, customerId: cust.id, date: invDate });
  }

  // 3c. Today's 4 Sales Invoices totaling ~₹8,42,560
  const todaySalesSpecs = [
    { custIdx: 3, mat: materialsByKey.agg20, qty: 420, rate: 480, cash: false },
    { custIdx: 4, mat: materialsByKey.msand, qty: 380, rate: 560, cash: false },
    { custIdx: 5, mat: materialsByKey.agg10, qty: 360, rate: 520, cash: true },
    { custIdx: 6, mat: materialsByKey.agg40, qty: 430, rate: 440, cash: false }
  ];
  for (let i = 0; i < todaySalesSpecs.length; i++) {
    const sp = todaySalesSpecs[i];
    const cust = customers[sp.custIdx % customers.length];
    const inv = await salesService.createSalesInvoice(
      {
        companyId,
        invoiceDate: today,
        customerPartyId: cust.id,
        customerName: cust.name,
        customerGstin: cust.gstin,
        vehicleNumber: vehicleNumbers[(i + 4) % vehicleNumbers.length],
        driverName: 'Suresh Naidu',
        destinationSite: cust.deliverySite || 'Quarry Site Delivery',
        creditDays: cust.creditDays || 30,
        lines: [
          {
            materialId: sp.mat.id,
            materialName: sp.mat.name,
            hsnCode: sp.mat.hsnCode,
            quantity: sp.qty,
            uom: sp.mat.uom,
            unitRate: sp.rate,
            gstRatePercent: 5
          }
        ],
        idempotencyKey: `demo-inv-today-${i}`
      },
      DEMO_USER
    );
    createdInvoices.push({ id: inv.id, grandTotal: inv.grandTotal, customerId: cust.id, date: today });
  }

  // 3d. 30 Delivery Challans (outward dispatch)
  for (let i = 0; i < 30; i++) {
    const cust = customers[i % customers.length];
    const mat = gradePool[i % gradePool.length];
    await salesService.createDeliveryChallan(
      {
        companyId,
        dispatchDate: shiftIsoDays(today, -(i % 15)),
        customerPartyId: cust.id,
        customerName: cust.name,
        vehicleNumber: vehicleNumbers[i % vehicleNumbers.length],
        driverName: 'Venkatesh Rao',
        destinationSite: cust.deliverySite || 'Quarry Site Delivery',
        materialId: mat.id,
        materialName: mat.name,
        grossWeightMt: 12.5 + 24 + (i % 8) * 3,
        tareWeightMt: 12.5,
        idempotencyKey: `demo-challan-${i}`
      },
      DEMO_USER
    );
  }

  // =========================================================================
  // 4. PURCHASE BILLS (42 bills)
  // =========================================================================
  const createdBills: Array<{ id: string; grandTotal: number; supplierId: string; date: string }> = [];

  // 4a. Alert Bills: Krishna Fuels (₹45,000 due today) & Venkateswara Transport (₹36,500 7 days overdue)
  const billKrishnaFuels = await purchasesService.createPurchaseBill(
    {
      companyId,
      supplierInvoiceNumber: 'KF/26-27/108',
      supplierInvoiceDate: shiftIsoDays(today, -15),
      billDate: shiftIsoDays(today, -15),
      supplierPartyId: supplierFuel.id,
      supplierName: supplierFuel.name,
      supplierGstin: supplierFuel.gstin,
      creditDays: 15, // Due today
      billCategory: 'INVENTORY_PURCHASE',
      lines: [
        {
          materialId: materialsByKey.diesel.id,
          materialName: materialsByKey.diesel.name,
          hsnCode: materialsByKey.diesel.hsnCode,
          quantity: 529.41,
          uom: 'Litre',
          unitRate: 85,
          gstRatePercent: 0
        }
      ],
      idempotencyKey: 'demo-bill-alert-krishna'
    },
    DEMO_USER
  );
  createdBills.push({ id: billKrishnaFuels.id, grandTotal: billKrishnaFuels.grandTotal, supplierId: supplierFuel.id, date: billKrishnaFuels.billDate });

  const suppVenkateswara = suppliers.find((s) => s.name.includes('Venkateswara')) || suppliers[2] || suppliers[0];
  const billVenkateswara = await purchasesService.createPurchaseBill(
    {
      companyId,
      supplierInvoiceNumber: 'VT/26-27/044',
      supplierInvoiceDate: shiftIsoDays(today, -22),
      billDate: shiftIsoDays(today, -22),
      supplierPartyId: suppVenkateswara.id,
      supplierName: suppVenkateswara.name,
      supplierGstin: suppVenkateswara.gstin,
      creditDays: 15, // 7 days overdue
      billCategory: 'OPERATING_EXPENSE',
      expenseLedgerId: expenseLedgerIds[3] || expenseLedgerIds[0],
      tdsSection: '194C',
      tdsRatePercent: 1,
      lines: [
        {
          materialId: materialsByKey.spares.id,
          materialName: 'Tipper Haulage & Transport Charges',
          hsnCode: '996511',
          quantity: 1,
          uom: 'Trip',
          unitRate: 30932.2,
          gstRatePercent: 18
        }
      ],
      idempotencyKey: 'demo-bill-alert-venkateswara'
    },
    DEMO_USER
  );
  createdBills.push({ id: billVenkateswara.id, grandTotal: billVenkateswara.grandTotal, supplierId: suppVenkateswara.id, date: billVenkateswara.billDate });

  // 4b. 40 Historical Purchase Bills
  for (let i = 0; i < 40; i++) {
    const supp = suppliers[(i + 2) % suppliers.length];
    const billDate = shiftIsoDays(today, -(2 + (i * 2) % 85));
    const isBoulder = i % 3 === 0;
    const mat = isBoulder ? materialsByKey.boulders : i % 3 === 1 ? materialsByKey.diesel : materialsByKey.spares;
    const qty = isBoulder ? 180 + (i % 4) * 30 : i % 3 === 1 ? 450 : 1;
    const rate = isBoulder ? 280 : i % 3 === 1 ? 85 : 18500;
    const gst = isBoulder ? 5 : i % 3 === 1 ? 0 : 18;

    const bill = await purchasesService.createPurchaseBill(
      {
        companyId,
        supplierInvoiceNumber: `SUP/${200 + i}`,
        supplierInvoiceDate: billDate,
        billDate,
        supplierPartyId: supp.id,
        supplierName: supp.name,
        supplierGstin: supp.gstin,
        creditDays: supp.creditDays || 30,
        billCategory: isBoulder ? 'INVENTORY_PURCHASE' : 'OPERATING_EXPENSE',
        expenseLedgerId: isBoulder ? undefined : expenseLedgerIds[i % expenseLedgerIds.length],
        lines: [
          {
            materialId: mat.id,
            materialName: mat.name,
            hsnCode: mat.hsnCode,
            quantity: qty,
            uom: mat.uom,
            unitRate: rate,
            gstRatePercent: gst
          }
        ],
        idempotencyKey: `demo-bill-hist-${i}`
      },
      DEMO_USER
    );
    createdBills.push({ id: bill.id, grandTotal: bill.grandTotal, supplierId: supp.id, date: billDate });
  }

  // =========================================================================
  // 5. BANKING: 7-DAY CASH FLOW + 30 RECEIPTS + 30 PAYMENTS + 10 CONTRAS + 10 JOURNALS + CHEQUES
  // =========================================================================
  const sevenDayFlow = [
    { delta: -6, received: 580000, paid: 350000 },
    { delta: -5, received: 720000, paid: 410000 },
    { delta: -4, received: 640000, paid: 380000 },
    { delta: -3, received: 490000, paid: 320000 },
    { delta: -2, received: 850000, paid: 510000 },
    { delta: -1, received: 780000, paid: 460000 },
    { delta: 0, received: 530000, paid: 215000 }
  ];

  const receiptVoucherIds: string[] = [];
  const paymentVoucherIds: string[] = [];

  for (let i = 0; i < sevenDayFlow.length; i++) {
    const f = sevenDayFlow[i];
    const vDate = shiftIsoDays(today, f.delta);
    const bankId = i % 3 === 0 ? sbiLedgerId : i % 3 === 1 ? hdfcLedgerId : iciciLedgerId;

    // Receipt Voucher
    const rcpt = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: vDate,
        narration: `Customer receipt via NEFT/RTGS (${customers[i % customers.length].name})`,
        referenceNo: `UTR-IN-${7001 + i}`,
        paymentMethod: PaymentMethod.NEFT,
        partyId: customers[i % customers.length].id,
        idempotencyKey: `demo-rcpt-7d-${i}`,
        lines: [
          { ledgerId: bankId, debit: f.received.toFixed(2), credit: '0.00' },
          { ledgerId: debtorLedgerId, debit: '0.00', credit: f.received.toFixed(2) }
        ]
      },
      DEMO_USER.id
    );
    receiptVoucherIds.push(rcpt.id);

    // Payment Voucher
    const pay = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.PAYMENT,
        voucherDate: vDate,
        narration: `Supplier & site payment (${suppliers[i % suppliers.length].name})`,
        referenceNo: `UTR-OUT-${8001 + i}`,
        paymentMethod: PaymentMethod.RTGS,
        partyId: suppliers[i % suppliers.length].id,
        idempotencyKey: `demo-pay-7d-${i}`,
        lines: [
          { ledgerId: creditorLedgerId, debit: f.paid.toFixed(2), credit: '0.00' },
          { ledgerId: bankId, debit: '0.00', credit: f.paid.toFixed(2) }
        ]
      },
      DEMO_USER.id
    );
    paymentVoucherIds.push(pay.id);
  }

  // 25 Additional Historical Receipts & 30 Expense / Supplier Payments (days -60 to -7)
  for (let i = 0; i < 25; i++) {
    const vDate = shiftIsoDays(today, -(8 + i * 2));
    const bankId = i % 2 === 0 ? sbiLedgerId : hdfcLedgerId;
    const rcptAmt = 45000 + (i % 5) * 15000;
    const rcpt = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: vDate,
        narration: `Aggregate bill collection — ${customers[(i + 5) % customers.length].name}`,
        referenceNo: `UPI-REF-${3000 + i}`,
        paymentMethod: i % 2 === 0 ? PaymentMethod.UPI : PaymentMethod.NEFT,
        partyId: customers[(i + 5) % customers.length].id,
        idempotencyKey: `demo-rcpt-hist-${i}`,
        lines: [
          { ledgerId: bankId, debit: rcptAmt.toFixed(2), credit: '0.00' },
          { ledgerId: debtorLedgerId, debit: '0.00', credit: rcptAmt.toFixed(2) }
        ]
      },
      DEMO_USER.id
    );
    receiptVoucherIds.push(rcpt.id);
  }

  const expenseLabels = [
    'Electricity & Power Bill',
    'Diesel Tanker & Fuel',
    'Machinery Maintenance',
    'Tipper Transportation',
    'Loading & Unloading Labour',
    'Office Stationery & Admin',
    'Conveyor Belt Repairs',
    'Excavator Hire Charges',
    'Vehicle Tyre & Service',
    'Quarry Site Camp Expenses'
  ];

  for (let i = 0; i < 30; i++) {
    const vDate = shiftIsoDays(today, -(7 + i * 2));
    const expLedger = expenseLedgerIds[i % expenseLedgerIds.length];
    const payAmt = 8500 + (i % 6) * 4500;
    const useCash = i % 4 === 0;
    const pay = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.PAYMENT,
        voucherDate: vDate,
        narration: `${expenseLabels[i % expenseLabels.length]} — ${shiftIsoDays(today, -(7 + i * 2))}`,
        referenceNo: useCash ? `CASH-${500 + i}` : `NEFT-EXP-${500 + i}`,
        paymentMethod: useCash ? PaymentMethod.CASH : PaymentMethod.NEFT,
        idempotencyKey: `demo-exp-hist-${i}`,
        lines: [
          { ledgerId: expLedger, debit: payAmt.toFixed(2), credit: '0.00' },
          { ledgerId: useCash ? cashLedgerId : sbiLedgerId, debit: '0.00', credit: payAmt.toFixed(2) }
        ]
      },
      DEMO_USER.id
    );
    paymentVoucherIds.push(pay.id);
  }

  // 10 Bank Transfers (Contra — excluded from Cash Flow bars!)
  // 5 SBI -> HDFC transfers & 5 Bank -> Cash petty-cash withdrawals (keeps Cash-in-Hand positive)
  for (let i = 0; i < 10; i++) {
    const vDate = shiftIsoDays(today, -(i * 3 + 1));
    await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.CONTRA,
        voucherDate: vDate,
        narration: i % 2 === 0 ? 'Fund transfer SBI to HDFC CC A/c' : 'Cash withdrawal from SBI for site expenses',
        referenceNo: `TRF-${900 + i}`,
        paymentMethod: PaymentMethod.NEFT,
        idempotencyKey: `demo-contra-${i}`,
        lines: [
          { ledgerId: i % 2 === 0 ? hdfcLedgerId : cashLedgerId, debit: '50000.00', credit: '0.00' },
          { ledgerId: sbiLedgerId, debit: '0.00', credit: '50000.00' }
        ]
      },
      DEMO_USER.id
    );
  }

  // 10 Journal Adjustments
  for (let i = 0; i < 10; i++) {
    const vDate = shiftIsoDays(today, -(i * 4 + 2));
    await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.JOURNAL,
        voucherDate: vDate,
        narration: `Monthly depreciation / accrual adjustment #${i + 1}`,
        referenceNo: `JRNL-${100 + i}`,
        idempotencyKey: `demo-journal-${i}`,
        lines: [
          { ledgerId: expenseLedgerIds[i % expenseLedgerIds.length], debit: '12500.00', credit: '0.00' },
          { ledgerId: creditorLedgerId, debit: '0.00', credit: '12500.00' }
        ]
      },
      DEMO_USER.id
    );
  }

  // 10 Cheque Transactions (5 PDCs, 2 Bounced, 3 Cleared)
  for (let i = 0; i < 10; i++) {
    const isPdc = i < 5;
    const isBounced = i === 5 || i === 6;
    const cust = customers[(i + 2) % customers.length];
    const chqAmt = i === 0 ? 125000 : 65000 + i * 5000;
    const chqVoucher = await accountingService.postVoucher(
      {
        companyId,
        financialYearId: fyId,
        voucherType: VoucherType.RECEIPT,
        voucherDate: shiftIsoDays(today, -(10 + i)),
        narration: `${isPdc ? 'PDC' : 'Cheque'} #${450110 + i} from ${cust.name}`,
        referenceNo: `CHQ-${450110 + i}`,
        paymentMethod: PaymentMethod.CHEQUE,
        partyId: cust.id,
        idempotencyKey: `demo-cheque-${i}`,
        lines: [
          { ledgerId: sbiLedgerId, debit: chqAmt.toFixed(2), credit: '0.00' },
          { ledgerId: debtorLedgerId, debit: '0.00', credit: chqAmt.toFixed(2) }
        ]
      },
      DEMO_USER.id
    );

    if (isBounced) {
      const cheques = await accountingService.getCheques(companyId);
      const target = cheques.find((c) => c.voucherId === chqVoucher.id);
      if (target && target.status !== ChequeStatus.BOUNCED) {
        await accountingService.bounceCheque(
          target.id,
          'Insufficient Funds — Demo Scenario',
          DEMO_USER.id
        );
      }
    }
  }

  // =========================================================================
  // 6. PARTIAL / FULL BILL ALLOCATIONS (So Outstanding & Ageing are Realistic)
  // =========================================================================
  // Mark ~half of historical invoices as partially/fully paid so total receivable stays realistic (~₹12–15L)
  for (let i = 3; i < createdInvoices.length - 4; i++) {
    const inv = createdInvoices[i];
    if (i % 3 === 0) continue; // Leave 1/3rd unpaid for ageing buckets
    const payFraction = i % 2 === 0 ? 1.0 : 0.6;
    const allocAmt = Math.round(inv.grandTotal * payFraction);
    if (allocAmt > 0 && receiptVoucherIds[i % receiptVoucherIds.length]) {
      try {
        await salesService.allocateReceiptToInvoices({
          companyId,
          receiptVoucherId: receiptVoucherIds[i % receiptVoucherIds.length],
          allocationDate: shiftIsoDays(inv.date, 2),
          allocations: [{ invoiceId: inv.id, amount: allocAmt }]
        });
      } catch {
        // Ignore if invoice balance changed
      }
    }
  }

  // Mark ~half of historical purchase bills as partially/fully paid
  for (let i = 2; i < createdBills.length; i++) {
    const bill = createdBills[i];
    if (i % 3 === 0) continue;
    const payFraction = i % 2 === 0 ? 1.0 : 0.55;
    const allocAmt = Math.round(bill.grandTotal * payFraction);
    if (allocAmt > 0 && paymentVoucherIds[i % paymentVoucherIds.length]) {
      try {
        await purchasesService.allocateSupplierPayment({
          companyId,
          paymentVoucherId: paymentVoucherIds[i % paymentVoucherIds.length],
          allocationDate: shiftIsoDays(bill.date, 3),
          allocations: [{ purchaseBillId: bill.id, amount: allocAmt }]
        });
      } catch {
        // Ignore if bill balance changed
      }
    }
  }
}
