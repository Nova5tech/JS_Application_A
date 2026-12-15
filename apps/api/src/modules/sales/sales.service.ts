import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import * as crypto from 'crypto';
import { CompanyService } from '../company/company.service';
import { PartyService } from '../masters/party.service';
import { InventoryService } from '../inventory/inventory.service';
import { AuditService } from '../audit/audit.service';
import {
  AuditAction,
  SalesInvoiceDto,
  SalesInvoiceLineDto,
  DeliveryChallanDto,
  DebtorAgeingItemDto,
  DebtorOverdueAlertDto,
  InvoicePaymentStatus
} from '@quarrybooks/shared';
import { CreateSalesInvoiceRequestDto, AllocateReceiptRequestDto } from './dto/sales-invoice.dto';
import { CreateDeliveryChallanRequestDto } from './dto/challan.dto';

interface BillAllocationRecord {
  id: string;
  companyId: string;
  receiptVoucherId: string;
  salesInvoiceId: string;
  allocatedAmount: number;
  allocationDate: string;
}

@Injectable()
export class SalesService {
  private invoices: Map<string, SalesInvoiceDto> = new Map();
  private challans: Map<string, DeliveryChallanDto> = new Map();
  private challanIdempotencyMap: Map<string, string> = new Map(); // key: `${companyId}:${idempotencyKey}` -> challanId
  private allocations: BillAllocationRecord[] = [];

  private invoiceCounter = 1;
  private challanCounter = 1;

  constructor(
    private readonly companyService: CompanyService,
    private readonly partyService: PartyService,
    private readonly inventoryService: InventoryService,
    private readonly auditService: AuditService
  ) {}

  // -------------------------------------------------------------
  // GST SALES INVOICING
  // -------------------------------------------------------------

  async createSalesInvoice(
    dto: CreateSalesInvoiceRequestDto,
    user: { id: string; username: string }
  ): Promise<SalesInvoiceDto & { creditLimitWarning?: string }> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.invoiceDate);

    if (!dto.lines || dto.lines.length === 0) {
      throw new BadRequestException('Sales invoice must contain at least one line item');
    }

    const customer = await this.partyService.getPartyById(dto.customerPartyId);
    if (!customer) {
      throw new NotFoundException(`Customer party with ID ${dto.customerPartyId} not found`);
    }

    const isInterstate = dto.isInterstate || false;
    let subtotalTaxable = new Decimal(0);
    let totalCgst = new Decimal(0);
    let totalSgst = new Decimal(0);
    let totalIgst = new Decimal(0);

    const lines: SalesInvoiceLineDto[] = dto.lines.map(line => {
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
        hsnCode: line.hsnCode || '25171010',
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

    const creditDays = dto.creditDays ?? customer.creditDays ?? 30;
    const invDate = new Date(dto.invoiceDate);
    invDate.setDate(invDate.getDate() + creditDays);
    const dueDate = invDate.toISOString().split('T')[0];

    const invoiceNumber = `INV/26-27/${String(this.invoiceCounter++).padStart(4, '0')}`;
    const invoiceId = crypto.randomUUID();

    // Credit limit check
    let creditLimitWarning: string | undefined;
    const currentCustomerBalance = new Decimal(customer.currentBalance || '0');
    const newTotalExposure = currentCustomerBalance.plus(grandTotalRounded);
    const creditLimit = new Decimal(customer.creditLimit || '0');

    if (creditLimit.greaterThan(0) && newTotalExposure.greaterThan(creditLimit)) {
      creditLimitWarning = `Customer credit limit of ₹ ${creditLimit.toFixed(2)} exceeded! Current exposure: ₹ ${newTotalExposure.toFixed(2)}`;
    }

    const invoice: SalesInvoiceDto = {
      id: invoiceId,
      companyId: dto.companyId,
      invoiceNumber,
      invoiceDate: dto.invoiceDate,
      dueDate,
      customerPartyId: dto.customerPartyId,
      customerName: dto.customerName,
      customerGstin: dto.customerGstin || customer.gstin,
      placeOfSupply: dto.placeOfSupply || (isInterstate ? '36-Telangana' : '37-Andhra Pradesh'),
      isInterstate,
      vehicleNumber: dto.vehicleNumber.toUpperCase().trim(),
      driverName: dto.driverName,
      destinationSite: dto.destinationSite,
      ewayBillNumber: dto.ewayBillNumber,
      weighbridgeSlipId: dto.weighbridgeSlipId,
      challanId: dto.challanId,
      subtotalTaxable: subtotalTaxable.toNumber(),
      cgstAmount: totalCgst.toNumber(),
      sgstAmount: totalSgst.toNumber(),
      igstAmount: totalIgst.toNumber(),
      totalTaxAmount: totalTax.toNumber(),
      roundOff: roundOff.toNumber(),
      grandTotal: grandTotalRounded.toNumber(),
      paidAmount: 0,
      balanceAmount: grandTotalRounded.toNumber(),
      paymentStatus: InvoicePaymentStatus.UNPAID,
      creditDays,
      status: 'POSTED',
      remarks: dto.remarks,
      lines,
      createdAt: new Date().toISOString()
    };

    this.invoices.set(invoice.id, invoice);

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.CREATE,
      entityType: 'SalesInvoice',
      entityId: invoice.id,
      details: {
        companyId: dto.companyId,
        invoiceNumber,
        customerName: dto.customerName,
        grandTotal: invoice.grandTotal,
        warning: creditLimitWarning
      }
    });

    return { ...invoice, creditLimitWarning };
  }

  getInvoices(companyId: string): SalesInvoiceDto[] {
    return Array.from(this.invoices.values()).filter(inv => inv.companyId === companyId);
  }

  getInvoiceById(id: string): SalesInvoiceDto {
    const invoice = this.invoices.get(id);
    if (!invoice) {
      throw new NotFoundException(`Sales invoice with ID ${id} not found`);
    }
    return invoice;
  }

  // -------------------------------------------------------------
  // OUTWARD DISPATCH DELIVERY CHALLAN (IDEMPOTENT)
  // -------------------------------------------------------------

  async createDeliveryChallan(
    dto: CreateDeliveryChallanRequestDto,
    user: { id: string; username: string }
  ): Promise<DeliveryChallanDto> {
    this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.dispatchDate);

    // Idempotency check: If this idempotencyKey was already processed, return existing challan without second deduction
    const idempotencyKey = `${dto.companyId}:${dto.idempotencyKey}`;
    const existingChallanId = this.challanIdempotencyMap.get(idempotencyKey);
    if (existingChallanId) {
      const existing = this.challans.get(existingChallanId);
      if (existing) {
        return existing;
      }
    }

    const gross = new Decimal(dto.grossWeightMt);
    const tare = new Decimal(dto.tareWeightMt);

    if (tare.greaterThanOrEqualTo(gross)) {
      throw new BadRequestException('Tare weight must be strictly less than gross weight');
    }

    const net = gross.minus(tare).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    if (net.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Net dispatch weight must be greater than zero');
    }

    // Check finished goods stock balance
    const stockBalance = this.inventoryService.getOrCreateStockBalance(
      dto.companyId,
      dto.materialId,
      dto.materialName,
      undefined as any,
      'Tonne'
    );
    const availableStock = new Decimal(stockBalance.currentStock);
    if (availableStock.lessThan(net)) {
      throw new BadRequestException(
        `Insufficient finished goods stock for ${dto.materialName}. Available: ${availableStock.toFixed(3)} MT, Requested: ${net.toFixed(3)} MT`
      );
    }

    // Decrement stock balance atomically
    const newStock = availableStock.minus(net);
    stockBalance.currentStock = newStock.toFixed(3);
    stockBalance.lastUpdatedAt = new Date().toISOString();

    const challanNumber = `DC/26-27/${String(this.challanCounter++).padStart(4, '0')}`;
    const challanId = crypto.randomUUID();

    const challan: DeliveryChallanDto = {
      id: challanId,
      companyId: dto.companyId,
      challanNumber,
      dispatchDate: dto.dispatchDate,
      customerPartyId: dto.customerPartyId,
      customerName: dto.customerName,
      vehicleNumber: dto.vehicleNumber.toUpperCase().trim(),
      driverName: dto.driverName,
      destinationSite: dto.destinationSite,
      materialId: dto.materialId,
      materialName: dto.materialName,
      quantityDispatchedMt: net.toNumber(),
      grossWeightMt: gross.toNumber(),
      tareWeightMt: tare.toNumber(),
      netWeightMt: net.toNumber(),
      status: 'DISPATCHED',
      idempotencyKey: dto.idempotencyKey,
      remarks: dto.remarks,
      createdAt: new Date().toISOString()
    };

    this.challans.set(challan.id, challan);
    this.challanIdempotencyMap.set(idempotencyKey, challan.id);

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.CREATE,
      entityType: 'DeliveryChallan',
      entityId: challan.id,
      details: {
        companyId: dto.companyId,
        challanNumber,
        netWeightMt: challan.netWeightMt,
        vehicleNumber: challan.vehicleNumber,
        idempotencyKey: dto.idempotencyKey
      }
    });

    return challan;
  }

  getDeliveryChallans(companyId: string): DeliveryChallanDto[] {
    return Array.from(this.challans.values()).filter(c => c.companyId === companyId);
  }

  // -------------------------------------------------------------
  // BILL-BY-BILL RECEIPT ALLOCATION
  // -------------------------------------------------------------

  async allocateReceiptToInvoices(dto: AllocateReceiptRequestDto): Promise<SalesInvoiceDto[]> {
    const updatedInvoices: SalesInvoiceDto[] = [];

    for (const alloc of dto.allocations) {
      const invoice = this.invoices.get(alloc.invoiceId);
      if (!invoice) {
        throw new NotFoundException(`Invoice ${alloc.invoiceId} not found`);
      }

      const allocAmount = new Decimal(alloc.amount);
      const currentBalance = new Decimal(invoice.balanceAmount);

      if (allocAmount.greaterThan(currentBalance)) {
        throw new BadRequestException(
          `Allocated amount (₹ ${allocAmount.toFixed(2)}) exceeds invoice balance (₹ ${currentBalance.toFixed(2)}) for invoice ${invoice.invoiceNumber}`
        );
      }

      const newPaid = new Decimal(invoice.paidAmount).plus(allocAmount);
      const newBal = currentBalance.minus(allocAmount);

      invoice.paidAmount = newPaid.toNumber();
      invoice.balanceAmount = newBal.toNumber();
      invoice.paymentStatus = newBal.isZero()
        ? InvoicePaymentStatus.PAID
        : newPaid.greaterThan(0)
        ? InvoicePaymentStatus.PARTIAL
        : InvoicePaymentStatus.UNPAID;

      this.allocations.push({
        id: crypto.randomUUID(),
        companyId: dto.companyId,
        receiptVoucherId: dto.receiptVoucherId,
        salesInvoiceId: invoice.id,
        allocatedAmount: allocAmount.toNumber(),
        allocationDate: dto.allocationDate
      });

      updatedInvoices.push(invoice);
    }

    return updatedInvoices;
  }

  // -------------------------------------------------------------
  // DEBTOR BILL-BY-BILL AGEING & OVERDUE ALERTS
  // -------------------------------------------------------------

  getDebtorAgeing(companyId: string, asOfDateStr?: string): DebtorAgeingItemDto[] {
    const asOfDate = asOfDateStr ? new Date(asOfDateStr) : new Date();
    const customerMap = new Map<string, DebtorAgeingItemDto>();

    const unpaidInvoices = Array.from(this.invoices.values()).filter(
      inv => inv.companyId === companyId && inv.balanceAmount > 0 && inv.status === 'POSTED'
    );

    for (const inv of unpaidInvoices) {
      const invDate = new Date(inv.invoiceDate);
      const diffTime = Math.abs(asOfDate.getTime() - invDate.getTime());
      const ageDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let item = customerMap.get(inv.customerPartyId);
      if (!item) {
        item = {
          customerPartyId: inv.customerPartyId,
          customerName: inv.customerName,
          creditLimit: 500000,
          creditDays: inv.creditDays || 30,
          currentBalance: 0,
          bucket0To30: 0,
          bucket31To60: 0,
          bucket61To90: 0,
          bucket90Plus: 0,
          totalOutstanding: 0,
          isOverdue: false,
          isCreditLimitExceeded: false,
          overdueBillsCount: 0
        };
        customerMap.set(inv.customerPartyId, item);
      }

      const bal = inv.balanceAmount;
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
        item.isOverdue = true;
        item.overdueBillsCount += 1;
      }
    }

    return Array.from(customerMap.values()).map(item => {
      item.isCreditLimitExceeded = item.creditLimit > 0 && item.totalOutstanding > item.creditLimit;
      return item;
    });
  }

  getOverdueAlerts(companyId: string): DebtorOverdueAlertDto[] {
    const ageing = this.getDebtorAgeing(companyId);
    return ageing
      .filter(a => a.isOverdue)
      .map(a => ({
        customerPartyId: a.customerPartyId,
        customerName: a.customerName,
        totalOverdue: a.bucket31To60 + a.bucket61To90 + a.bucket90Plus,
        oldestOverdueDays: a.bucket90Plus > 0 ? 90 : a.bucket61To90 > 0 ? 60 : 35,
        unpaidInvoicesCount: a.overdueBillsCount
      }));
  }
}
