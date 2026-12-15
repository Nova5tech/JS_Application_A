import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import * as crypto from 'crypto';
import { CompanyService } from '../company/company.service';
import { PartyService } from '../masters/party.service';
import { InventoryService } from '../inventory/inventory.service';
import { AuditService } from '../audit/audit.service';
import { SalesService } from '../sales/sales.service';
import {
  AuditAction,
  PurchaseBillDto,
  PurchaseBillLineDto,
  CreditorAgeingItemDto,
  DueThisWeekItemDto,
  Gstr1SummaryDto,
  Gstr3bSummaryDto,
  HsnSummaryDto,
  HsnLineDto,
  MaterialCategory
} from '@quarrybooks/shared';
import { CreatePurchaseBillRequestDto, AllocateSupplierPaymentRequestDto } from './dto/purchase-bill.dto';

interface SupplierBillAllocationRecord {
  id: string;
  companyId: string;
  paymentVoucherId: string;
  purchaseBillId: string;
  allocatedAmount: number;
  allocationDate: string;
}

@Injectable()
export class PurchasesService {
  private purchaseBills: Map<string, PurchaseBillDto> = new Map();
  private allocations: SupplierBillAllocationRecord[] = [];
  private billCounter = 1;

  constructor(
    private readonly companyService: CompanyService,
    private readonly partyService: PartyService,
    private readonly inventoryService: InventoryService,
    private readonly auditService: AuditService,
    private readonly salesService: SalesService
  ) {}

  // -------------------------------------------------------------
  // PURCHASE BILLS & INWARD LINKAGE
  // -------------------------------------------------------------

  async createPurchaseBill(
    dto: CreatePurchaseBillRequestDto,
    user: { id: string; username: string }
  ): Promise<PurchaseBillDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.billDate);

    if (!dto.lines || dto.lines.length === 0) {
      throw new BadRequestException('Purchase bill must contain at least one line item');
    }

    const supplier = await this.partyService.getPartyById(dto.supplierPartyId);
    if (!supplier) {
      throw new NotFoundException(`Supplier party with ID ${dto.supplierPartyId} not found`);
    }

    const isInterstate = dto.isInterstate || false;
    let subtotalTaxable = new Decimal(0);
    let totalCgst = new Decimal(0);
    let totalSgst = new Decimal(0);
    let totalIgst = new Decimal(0);

    const lines: PurchaseBillLineDto[] = dto.lines.map(line => {
      const qty = new Decimal(line.quantity).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
      const rate = new Decimal(line.unitRate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const taxable = qty.times(rate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      subtotalTaxable = subtotalTaxable.plus(taxable);

      let cgstRate = new Decimal(0);
      let sgstRate = new Decimal(0);
      let igstRate = new Decimal(0);
      let cgstAmount = new Decimal(0);
      let sgstAmount = new Decimal(0);
      let igstAmount = new Decimal(0);

      const gstRate = new Decimal(line.gstRatePercent);

      if (isInterstate) {
        igstRate = gstRate;
        igstAmount = taxable.times(igstRate).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        totalIgst = totalIgst.plus(igstAmount);
      } else {
        cgstRate = gstRate.dividedBy(2);
        sgstRate = gstRate.dividedBy(2);
        cgstAmount = taxable.times(cgstRate).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        sgstAmount = taxable.times(sgstRate).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        totalCgst = totalCgst.plus(cgstAmount);
        totalSgst = totalSgst.plus(sgstAmount);
      }

      const lineTotal = taxable.plus(cgstAmount).plus(sgstAmount).plus(igstAmount);

      return {
        id: crypto.randomUUID(),
        materialId: line.materialId,
        materialName: line.materialName,
        hsnCode: line.hsnCode,
        quantity: qty.toNumber(),
        uom: line.uom || 'Tonne',
        unitRate: rate.toNumber(),
        taxableAmount: taxable.toNumber(),
        cgstRate: cgstRate.toNumber(),
        cgstAmount: cgstAmount.toNumber(),
        sgstRate: sgstRate.toNumber(),
        sgstAmount: sgstAmount.toNumber(),
        igstRate: igstRate.toNumber(),
        igstAmount: igstAmount.toNumber(),
        totalAmount: lineTotal.toNumber()
      };
    });

    const totalTax = totalCgst.plus(totalSgst).plus(totalIgst);
    const unroundedTotal = subtotalTaxable.plus(totalTax);
    const grandTotalRounded = unroundedTotal.round();
    const roundOff = grandTotalRounded.minus(unroundedTotal);

    const creditDays = dto.creditDays ?? supplier.creditDays ?? 30;
    const bDate = new Date(dto.billDate);
    bDate.setDate(bDate.getDate() + creditDays);
    const dueDate = bDate.toISOString().split('T')[0];

    const billNumber = `PUR/26-27/${String(this.billCounter++).padStart(4, '0')}`;
    const billId = crypto.randomUUID();

    const bill: PurchaseBillDto = {
      id: billId,
      companyId: dto.companyId,
      billNumber,
      supplierInvoiceNumber: dto.supplierInvoiceNumber,
      supplierInvoiceDate: dto.supplierInvoiceDate,
      billDate: dto.billDate,
      dueDate,
      supplierPartyId: dto.supplierPartyId,
      supplierName: dto.supplierName,
      supplierGstin: dto.supplierGstin || supplier.gstin,
      isInterstate,
      inwardSlipId: dto.inwardSlipId,
      subtotalTaxable: subtotalTaxable.toNumber(),
      cgstAmount: totalCgst.toNumber(),
      sgstAmount: totalSgst.toNumber(),
      igstAmount: totalIgst.toNumber(),
      totalTaxAmount: totalTax.toNumber(),
      roundOff: roundOff.toNumber(),
      grandTotal: grandTotalRounded.toNumber(),
      paidAmount: 0,
      balanceAmount: grandTotalRounded.toNumber(),
      paymentStatus: 'UNPAID',
      creditDays,
      status: 'POSTED',
      remarks: dto.remarks,
      lines,
      createdAt: new Date().toISOString()
    };

    // If purchase is direct diesel or stores consumable (without inward slip), update stock balance
    if (!dto.inwardSlipId) {
      for (const line of dto.lines) {
        if (line.materialName.toLowerCase().includes('diesel')) {
          const balance = this.inventoryService.getOrCreateStockBalance(
            dto.companyId,
            line.materialId,
            line.materialName,
            MaterialCategory.FUEL,
            'Litre'
          );
          balance.currentStock = new Decimal(balance.currentStock).plus(line.quantity).toFixed(2);
          balance.lastUpdatedAt = new Date().toISOString();
        }
      }
    }

    this.purchaseBills.set(bill.id, bill);

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.CREATE,
      entityType: 'PurchaseBill',
      entityId: bill.id,
      details: {
        companyId: dto.companyId,
        billNumber,
        supplierName: dto.supplierName,
        grandTotal: bill.grandTotal,
        inwardSlipId: dto.inwardSlipId
      }
    });

    return bill;
  }

  getPurchaseBills(companyId: string): PurchaseBillDto[] {
    return Array.from(this.purchaseBills.values()).filter(b => b.companyId === companyId);
  }

  // -------------------------------------------------------------
  // SUPPLIER PAYMENT ALLOCATION
  // -------------------------------------------------------------

  async allocateSupplierPayment(dto: AllocateSupplierPaymentRequestDto): Promise<PurchaseBillDto[]> {
    const updatedBills: PurchaseBillDto[] = [];

    for (const alloc of dto.allocations) {
      const bill = this.purchaseBills.get(alloc.purchaseBillId);
      if (!bill) {
        throw new NotFoundException(`Purchase bill ${alloc.purchaseBillId} not found`);
      }

      const allocAmount = new Decimal(alloc.amount);
      const currentBalance = new Decimal(bill.balanceAmount);

      if (allocAmount.greaterThan(currentBalance)) {
        throw new BadRequestException(
          `Allocated amount (₹ ${allocAmount.toFixed(2)}) exceeds bill remaining balance (₹ ${currentBalance.toFixed(2)}) for bill ${bill.billNumber}`
        );
      }

      const newPaid = new Decimal(bill.paidAmount).plus(allocAmount);
      const newBal = currentBalance.minus(allocAmount);

      bill.paidAmount = newPaid.toNumber();
      bill.balanceAmount = newBal.toNumber();
      bill.paymentStatus = newBal.isZero()
        ? 'PAID'
        : newPaid.greaterThan(0)
        ? 'PARTIAL'
        : 'UNPAID';

      this.allocations.push({
        id: crypto.randomUUID(),
        companyId: dto.companyId,
        paymentVoucherId: dto.paymentVoucherId,
        purchaseBillId: bill.id,
        allocatedAmount: allocAmount.toNumber(),
        allocationDate: dto.allocationDate
      });

      updatedBills.push(bill);
    }

    return updatedBills;
  }

  // -------------------------------------------------------------
  // CREDITOR AGEING & DUE-THIS-WEEK PLANNER
  // -------------------------------------------------------------

  getCreditorAgeing(companyId: string, asOfDateStr?: string): CreditorAgeingItemDto[] {
    const asOfDate = asOfDateStr ? new Date(asOfDateStr) : new Date();
    const supplierMap = new Map<string, CreditorAgeingItemDto>();

    const unpaidBills = Array.from(this.purchaseBills.values()).filter(
      b => b.companyId === companyId && b.balanceAmount > 0 && b.status === 'POSTED'
    );

    for (const bill of unpaidBills) {
      const billDate = new Date(bill.billDate);
      const diffTime = Math.abs(asOfDate.getTime() - billDate.getTime());
      const ageDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let item = supplierMap.get(bill.supplierPartyId);
      if (!item) {
        item = {
          supplierPartyId: bill.supplierPartyId,
          supplierName: bill.supplierName,
          supplierGstin: bill.supplierGstin,
          creditDays: bill.creditDays || 30,
          currentBalance: 0,
          bucket0To30: 0,
          bucket31To60: 0,
          bucket61To90: 0,
          bucket90Plus: 0,
          totalOutstanding: 0,
          overdueBillsCount: 0
        };
        supplierMap.set(bill.supplierPartyId, item);
      }

      const bal = bill.balanceAmount;
      item.totalOutstanding = new Decimal(item.totalOutstanding).plus(bal).toNumber();
      item.currentBalance = item.totalOutstanding;

      if (ageDays <= 30) {
        item.bucket0To30 = new Decimal(item.bucket0To30).plus(bal).toNumber();
      } else if (ageDays <= 60) {
        item.bucket31To60 = new Decimal(item.bucket31To60).plus(bal).toNumber();
      } else if (ageDays <= 90) {
        item.bucket61To90 = new Decimal(item.bucket61To90).plus(bal).toNumber();
      } else {
        item.bucket90Plus = new Decimal(item.bucket90Plus).plus(bal).toNumber();
      }

      if (ageDays > item.creditDays) {
        item.overdueBillsCount += 1;
      }
    }

    return Array.from(supplierMap.values());
  }

  getDueThisWeek(companyId: string, referenceDateStr?: string): DueThisWeekItemDto[] {
    const refDate = referenceDateStr ? new Date(referenceDateStr) : new Date();
    // Week bounds: from start of current week (Monday) to end of week (+7 days)
    const weekEnd = new Date(refDate);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const bills = Array.from(this.purchaseBills.values()).filter(
      b => b.companyId === companyId && b.balanceAmount > 0 && b.status === 'POSTED'
    );

    const dueList: DueThisWeekItemDto[] = [];

    for (const b of bills) {
      const dDate = new Date(b.dueDate);
      const diffMs = dDate.getTime() - refDate.getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (daysRemaining <= 7) {
        dueList.push({
          purchaseBillId: b.id,
          billNumber: b.billNumber,
          supplierInvoiceNumber: b.supplierInvoiceNumber,
          supplierName: b.supplierName,
          dueDate: b.dueDate,
          balanceAmount: b.balanceAmount,
          daysRemaining,
          status: daysRemaining < 0 ? 'OVERDUE' : daysRemaining === 0 ? 'DUE TODAY' : `DUE IN ${daysRemaining} DAYS`
        });
      }
    }

    return dueList.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }

  // -------------------------------------------------------------
  // STATUTORY GST REPORTS (GSTR-1, GSTR-3B & HSN SUMMARY)
  // -------------------------------------------------------------

  getGstr1Summary(companyId: string, fromDate?: string, toDate?: string): Gstr1SummaryDto {
    const allInvoices = this.salesService.getInvoices(companyId);
    let filtered = allInvoices.filter(inv => inv.status === 'POSTED');

    if (fromDate) filtered = filtered.filter(inv => inv.invoiceDate >= fromDate);
    if (toDate) filtered = filtered.filter(inv => inv.invoiceDate <= toDate);

    let totalTaxable = new Decimal(0);
    let totalCgst = new Decimal(0);
    let totalSgst = new Decimal(0);
    let totalIgst = new Decimal(0);
    let totalInvVal = new Decimal(0);

    const b2bInvoices = filtered.map(inv => {
      totalTaxable = totalTaxable.plus(inv.subtotalTaxable);
      totalCgst = totalCgst.plus(inv.cgstAmount);
      totalSgst = totalSgst.plus(inv.sgstAmount);
      totalIgst = totalIgst.plus(inv.igstAmount);
      totalInvVal = totalInvVal.plus(inv.grandTotal);

      return {
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.invoiceDate,
        customerGstin: inv.customerGstin || 'URP',
        customerName: inv.customerName,
        placeOfSupply: inv.placeOfSupply,
        isInterstate: inv.isInterstate,
        taxableValue: inv.subtotalTaxable,
        cgstAmount: inv.cgstAmount,
        sgstAmount: inv.sgstAmount,
        igstAmount: inv.igstAmount,
        invoiceValue: inv.grandTotal
      };
    });

    return {
      companyId,
      periodFrom: fromDate || '2026-04-01',
      periodTo: toDate || '2027-03-31',
      b2bInvoices,
      totalB2BCount: b2bInvoices.length,
      totalTaxableValue: totalTaxable.toNumber(),
      totalCgst: totalCgst.toNumber(),
      totalSgst: totalSgst.toNumber(),
      totalIgst: totalIgst.toNumber(),
      totalInvoiceValue: totalInvVal.toNumber()
    };
  }

  getGstr3bSummary(companyId: string, fromDate?: string, toDate?: string): Gstr3bSummaryDto {
    // 1. Outward Taxable Supplies (from SalesService)
    const gstr1 = this.getGstr1Summary(companyId, fromDate, toDate);

    // 2. Eligible Inward Supplies Input Tax Credit (from PurchaseBills)
    let purchaseList = Array.from(this.purchaseBills.values()).filter(
      b => b.companyId === companyId && b.status === 'POSTED'
    );
    if (fromDate) purchaseList = purchaseList.filter(b => b.billDate >= fromDate);
    if (toDate) purchaseList = purchaseList.filter(b => b.billDate <= toDate);

    let itcTaxable = new Decimal(0);
    let itcCgst = new Decimal(0);
    let itcSgst = new Decimal(0);
    let itcIgst = new Decimal(0);

    for (const b of purchaseList) {
      itcTaxable = itcTaxable.plus(b.subtotalTaxable);
      itcCgst = itcCgst.plus(b.cgstAmount);
      itcSgst = itcSgst.plus(b.sgstAmount);
      itcIgst = itcIgst.plus(b.igstAmount);
    }

    const outwardTax = new Decimal(gstr1.totalCgst).plus(gstr1.totalSgst).plus(gstr1.totalIgst);
    const totalItc = itcCgst.plus(itcSgst).plus(itcIgst);

    // 3. Net Tax Payable in Cash (Outward - ITC, minimum 0)
    const netCgst = Decimal.max(0, new Decimal(gstr1.totalCgst).minus(itcCgst));
    const netSgst = Decimal.max(0, new Decimal(gstr1.totalSgst).minus(itcSgst));
    const netIgst = Decimal.max(0, new Decimal(gstr1.totalIgst).minus(itcIgst));
    const totalNetPayable = netCgst.plus(netSgst).plus(netIgst);

    return {
      companyId,
      periodFrom: fromDate || '2026-04-01',
      periodTo: toDate || '2027-03-31',
      outwardTaxableSupplies: {
        taxableValue: gstr1.totalTaxableValue,
        cgst: gstr1.totalCgst,
        sgst: gstr1.totalSgst,
        igst: gstr1.totalIgst,
        totalTax: outwardTax.toNumber()
      },
      eligibleItcInwardSupplies: {
        taxableValue: itcTaxable.toNumber(),
        cgst: itcCgst.toNumber(),
        sgst: itcSgst.toNumber(),
        igst: itcIgst.toNumber(),
        totalItc: totalItc.toNumber()
      },
      netTaxPayableInCash: {
        cgst: netCgst.toNumber(),
        sgst: netSgst.toNumber(),
        igst: netIgst.toNumber(),
        totalNetPayable: totalNetPayable.toNumber()
      }
    };
  }

  getHsnSummary(companyId: string, fromDate?: string, toDate?: string): HsnSummaryDto {
    const allInvoices = this.salesService.getInvoices(companyId);
    let filtered = allInvoices.filter(inv => inv.status === 'POSTED');

    if (fromDate) filtered = filtered.filter(inv => inv.invoiceDate >= fromDate);
    if (toDate) filtered = filtered.filter(inv => inv.invoiceDate <= toDate);

    const hsnMap = new Map<string, HsnLineDto>();
    let grandTaxable = new Decimal(0);
    let grandTax = new Decimal(0);

    for (const inv of filtered) {
      for (const line of inv.lines) {
        const code = line.hsnCode || '25171010';
        let hsnItem = hsnMap.get(code);
        if (!hsnItem) {
          hsnItem = {
            hsnCode: code,
            description: code === '25171010' ? 'Crushed Stone & Graded Aggregates' : 'Manufactured Sand (Zone II)',
            uom: line.uom || 'Tonne',
            totalQuantity: 0,
            totalTaxableValue: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            igstAmount: 0,
            totalTaxAmount: 0
          };
          hsnMap.set(code, hsnItem);
        }

        hsnItem.totalQuantity = new Decimal(hsnItem.totalQuantity).plus(line.quantity).toNumber();
        hsnItem.totalTaxableValue = new Decimal(hsnItem.totalTaxableValue).plus(line.taxableAmount).toNumber();
        hsnItem.cgstAmount = new Decimal(hsnItem.cgstAmount).plus(line.cgstAmount).toNumber();
        hsnItem.sgstAmount = new Decimal(hsnItem.sgstAmount).plus(line.sgstAmount).toNumber();
        hsnItem.igstAmount = new Decimal(hsnItem.igstAmount).plus(line.igstAmount).toNumber();
        const tax = new Decimal(line.cgstAmount).plus(line.sgstAmount).plus(line.igstAmount);
        hsnItem.totalTaxAmount = new Decimal(hsnItem.totalTaxAmount).plus(tax).toNumber();

        grandTaxable = grandTaxable.plus(line.taxableAmount);
        grandTax = grandTax.plus(tax);
      }
    }

    return {
      companyId,
      periodFrom: fromDate || '2026-04-01',
      periodTo: toDate || '2027-03-31',
      lines: Array.from(hsnMap.values()),
      grandTaxableValue: grandTaxable.toNumber(),
      grandTaxAmount: grandTax.toNumber()
    };
  }
}
