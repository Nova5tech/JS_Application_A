import {
  Injectable,
  BadRequestException,
  NotFoundException
} from '@nestjs/common';
import {
  VoucherDto,
  VoucherLineDto,
  VoucherType,
  VoucherStatus,
  PaymentMethod,
  ChequeStatus,
  ChequeRecordDto,
  BrsSummaryDto,
  DayBookItemDto,
  LedgerStatementLineDto,
  TrialBalanceItemDto,
  BrsRecordDto,
  AuditAction
} from '@quarrybooks/shared';
import * as crypto from 'crypto';
import { CreateVoucherDto, VoucherFilterDto } from './dto/voucher.dto';
import { MatchBrsDto } from './dto/brs.dto';
import { CompanyService } from '../company/company.service';
import { AccountsService, LedgerItem } from '../masters/accounts.service';
import { AuditService } from '../audit/audit.service';
import Decimal from 'decimal.js';

@Injectable()
export class AccountingService {
  private vouchers: Map<string, VoucherDto> = new Map();
  private voucherCounters: Map<string, number> = new Map(); // e.g. "RECEIPT-2026-27" -> 1
  private brsRecords: Map<string, BrsRecordDto> = new Map();
  private cheques: Map<string, ChequeRecordDto> = new Map();
  private idempotencyMap: Map<string, string> = new Map(); // key: `${companyId}:${idempotencyKey}` -> voucherId

  constructor(
    private readonly companyService: CompanyService,
    private readonly accountsService: AccountsService,
    private readonly auditService: AuditService
  ) {
    this.seedDefaultVouchers();
  }

  private seedDefaultVouchers() {
    const companyId = '50000000-0000-0000-0000-000000000001';
    const fyId = '60000000-0000-0000-0000-000000000001';

    // Seed a balanced sample receipt: Customer payment received into SBI Bank
    const v1: VoucherDto = {
      id: 'a0000000-0000-0000-0000-000000000001',
      companyId,
      financialYearId: fyId,
      voucherType: VoucherType.RECEIPT,
      voucherNumber: 'RCPT/26-27/0001',
      voucherDate: '2026-05-10',
      narration: 'Received RTGS from Sri Venkateswara Constructions against INV-26-0042',
      referenceNo: 'RTGS-SBIN12093849',
      status: VoucherStatus.POSTED,
      totalAmount: '180000.00',
      lines: [
        {
          id: 'b0000000-0000-0000-0000-000000000001',
          ledgerId: '90000000-0000-0000-0000-000000000002', // Bank SBI
          ledgerName: 'State Bank of India — Current A/c 3892019482',
          ledgerCode: 'LED-BANK-SBI',
          debit: '180000.00',
          credit: '0.00',
          lineOrder: 1
        },
        {
          id: 'b0000000-0000-0000-0000-000000000002',
          ledgerId: '90000000-0000-0000-0000-000000000003', // Customer SVC / Capital
          ledgerName: 'Sri Venkateswara Constructions',
          ledgerCode: 'CUST-001',
          debit: '0.00',
          credit: '180000.00',
          lineOrder: 2
        }
      ],
      createdAt: '2026-05-10T10:30:00.000Z'
    };

    // Seed BRS Record for the bank receipt
    const brs1: BrsRecordDto = {
      id: 'c0000000-0000-0000-0000-000000000001',
      voucherId: v1.id,
      voucherNumber: v1.voucherNumber,
      voucherDate: v1.voucherDate,
      bankLedgerId: '90000000-0000-0000-0000-000000000002',
      bankLedgerName: 'State Bank of India — Current A/c 3892019482',
      particulars: 'Sri Venkateswara Constructions (RTGS-SBIN12093849)',
      amount: '180000.00',
      direction: 'DEPOSIT',
      voucherType: VoucherType.RECEIPT,
      statementDate: '2026-05-11',
      clearanceDate: '2026-05-11',
      isReconciled: true,
      notes: 'Cleared on bank statement dated 11-May-2026'
    };

    this.vouchers.set(v1.id, v1);
    this.brsRecords.set(brs1.id, brs1);
    this.voucherCounters.set('RECEIPT-2026-27', 1);
  }

  private generateVoucherNumber(voucherType: VoucherType, fyCode: string): string {
    const prefixes: Record<VoucherType, string> = {
      [VoucherType.RECEIPT]: 'RCPT',
      [VoucherType.PAYMENT]: 'PMNT',
      [VoucherType.CONTRA]: 'CNTR',
      [VoucherType.JOURNAL]: 'JRNL',
      [VoucherType.SALES]: 'INV',
      [VoucherType.PURCHASE]: 'PUR'
    };

    const prefix = prefixes[voucherType] || 'VCH';
    const key = `${voucherType}-${fyCode}`;
    const nextSeq = (this.voucherCounters.get(key) || 0) + 1;
    this.voucherCounters.set(key, nextSeq);

    return `${prefix}/${fyCode}/${nextSeq.toString().padStart(4, '0')}`;
  }

  /**
   * Posts an accounting voucher with strict double-entry verification.
   * Invariant: Total Debits == Total Credits.
   */
  async postVoucher(dto: CreateVoucherDto, userId?: string): Promise<VoucherDto> {
    // 0. Idempotency Check (prevents duplicate posting on double-click or network retry)
    if (dto.idempotencyKey) {
      const idemKey = `${dto.companyId}:${dto.idempotencyKey}`;
      const existingId = this.idempotencyMap.get(idemKey);
      if (existingId) {
        const existingVoucher = this.vouchers.get(existingId);
        if (existingVoucher) {
          return existingVoucher;
        }
      }
    }

    if (!dto.lines || dto.lines.length < 2) {
      throw new BadRequestException('Voucher must contain at least 2 posting lines (Debit and Credit)');
    }

    // 1. Period Lock Invariant Check
    await this.companyService.assertDateNotInLockedPeriod(dto.companyId, dto.voucherDate);

    // 1b. Payment Method Reference Validation
    if (
      dto.paymentMethod &&
      [PaymentMethod.CHEQUE, PaymentMethod.NEFT, PaymentMethod.RTGS, PaymentMethod.UPI].includes(
        dto.paymentMethod
      ) &&
      !dto.referenceNo?.trim() &&
      !dto.chequeDetails?.chequeNumber?.trim()
    ) {
      throw new BadRequestException(
        `Please enter a ${dto.paymentMethod === PaymentMethod.CHEQUE ? 'Cheque Number' : 'Transaction Reference / UTR Number'} for ${dto.paymentMethod} transactions.`
      );
    }

    // 1c. Contra Same-Account Prevention
    if (dto.voucherType === VoucherType.CONTRA) {
      const drLedgers = new Set(dto.lines.filter((l) => new Decimal(l.debit || '0').gt(0)).map((l) => l.ledgerId));
      const crLedgers = new Set(dto.lines.filter((l) => new Decimal(l.credit || '0').gt(0)).map((l) => l.ledgerId));
      for (const id of drLedgers) {
        if (crLedgers.has(id)) {
          throw new BadRequestException(
            'Cannot transfer money to the same account. Please choose a different destination account.'
          );
        }
      }
    }

    // 2. Double-Entry Balancing Verification using Decimal.js
    let sumDebits = new Decimal(0);
    let sumCredits = new Decimal(0);

    const validatedLines: VoucherLineDto[] = [];

    for (let i = 0; i < dto.lines.length; i++) {
      const line = dto.lines[i];
      const ledger = await this.accountsService.getLedgerById(line.ledgerId);

      const dr = new Decimal(line.debit || '0.00');
      const cr = new Decimal(line.credit || '0.00');

      if (dr.isNegative() || cr.isNegative()) {
        throw new BadRequestException(`Line ${i + 1}: Debit and credit amounts cannot be negative`);
      }

      if (dr.isZero() && cr.isZero()) {
        throw new BadRequestException(`Line ${i + 1}: Line must have either a debit or credit amount`);
      }

      if (!dr.isZero() && !cr.isZero()) {
        throw new BadRequestException(`Line ${i + 1}: A line cannot have both debit and credit amounts`);
      }

      sumDebits = sumDebits.add(dr);
      sumCredits = sumCredits.add(cr);

      validatedLines.push({
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2),
        ledgerId: line.ledgerId,
        ledgerName: ledger.name,
        ledgerCode: ledger.code,
        debit: dr.toFixed(2),
        credit: cr.toFixed(2),
        narration: line.narration,
        lineOrder: i + 1
      });
    }

    const difference = sumDebits.minus(sumCredits).abs();

    if (!sumDebits.equals(sumCredits)) {
      throw new BadRequestException(
        `Voucher out of balance! Total Debits (₹${sumDebits.toFixed(
          2
        )}) does not equal Total Credits (₹${sumCredits.toFixed(
          2
        )}). Out-of-balance difference: ₹${difference.toFixed(2)}`
      );
    }

    // 3. Sequential Voucher Number Generation
    const fyList = await this.companyService.getFinancialYears(dto.companyId);
    const fy = fyList.find((f) => f.id === dto.financialYearId) || { code: '2026-27' };
    const voucherNumber = this.generateVoucherNumber(dto.voucherType, fy.code);

    const voucherId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);

    const voucher: VoucherDto = {
      id: voucherId,
      companyId: dto.companyId,
      financialYearId: dto.financialYearId,
      voucherType: dto.voucherType,
      voucherNumber,
      voucherDate: dto.voucherDate,
      narration: dto.narration,
      referenceNo: dto.referenceNo || dto.chequeDetails?.chequeNumber,
      paymentMethod: dto.paymentMethod,
      instrumentDate: dto.instrumentDate || dto.chequeDetails?.chequeDate,
      idempotencyKey: dto.idempotencyKey,
      partyId: dto.partyId,
      status: VoucherStatus.POSTED,
      totalAmount: sumDebits.toFixed(2),
      lines: validatedLines,
      createdBy: userId,
      createdAt: new Date().toISOString()
    };

    // 4. Atomically Update Ledger Balances & Mark Ledgers Used
    let bankLineLedger: LedgerItem | undefined;
    let partyLineLedger: LedgerItem | undefined;

    for (const line of validatedLines) {
      const ledger = await this.accountsService.getLedgerById(line.ledgerId);
      this.accountsService.markLedgerUsed(ledger.id);

      const dr = new Decimal(line.debit);
      const cr = new Decimal(line.credit);

      let current = new Decimal(ledger.currentBalance);
      if (ledger.balanceType === 'DR') {
        current = current.add(dr).minus(cr);
      } else {
        current = current.add(cr).minus(dr);
      }

      ledger.currentBalance = current.toFixed(2);

      // 5. If line affects a Bank Account, create a Bank Reconciliation (BRS) entry
      const isBankLedger =
        ledger.groupId === '40000000-0000-0000-0000-000000000002' ||
        ledger.code.includes('BANK');
      if (isBankLedger) {
        bankLineLedger = ledger;
        const brsId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
        const brsRecord: BrsRecordDto = {
          id: brsId,
          voucherId: voucher.id,
          voucherNumber: voucher.voucherNumber,
          voucherDate: voucher.voucherDate,
          bankLedgerId: ledger.id,
          bankLedgerName: ledger.name,
          particulars: dto.narration || `${voucher.voucherType} ${voucher.voucherNumber}`,
          amount: dr.isZero() ? cr.toFixed(2) : dr.toFixed(2),
          direction: dr.isZero() ? 'WITHDRAWAL' : 'DEPOSIT',
          voucherType: voucher.voucherType,
          isReconciled: false
        };
        this.brsRecords.set(brsId, brsRecord);
      } else {
        partyLineLedger = ledger;
      }
    }

    // 6. If Payment Method is CHEQUE on Receipt/Payment, register in PDC / Cheque Register
    if (
      (dto.paymentMethod === PaymentMethod.CHEQUE || dto.chequeDetails) &&
      (dto.voucherType === VoucherType.RECEIPT || dto.voucherType === VoucherType.PAYMENT)
    ) {
      const chqId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
      const chequeDate = dto.chequeDetails?.chequeDate || dto.instrumentDate || dto.voucherDate;
      const chequeRecord: ChequeRecordDto = {
        id: chqId,
        companyId: dto.companyId,
        voucherId: voucher.id,
        voucherNumber: voucher.voucherNumber,
        voucherType: dto.voucherType,
        partyId: dto.partyId,
        partyName: dto.chequeDetails?.partyName || partyLineLedger?.name || 'Party',
        partyLedgerId: partyLineLedger?.id,
        bankLedgerId: bankLineLedger?.id || '90000000-0000-0000-0000-000000000002',
        bankName: dto.chequeDetails?.bankName || bankLineLedger?.name || 'Bank Account',
        chequeNumber: dto.chequeDetails?.chequeNumber || dto.referenceNo || 'CHQ',
        chequeDate,
        dueDate: dto.chequeDetails?.dueDate || chequeDate,
        amount: voucher.totalAmount,
        status: ChequeStatus.PENDING,
        createdAt: new Date().toISOString()
      };
      this.cheques.set(chqId, chequeRecord);
    }

    this.vouchers.set(voucherId, voucher);
    if (dto.idempotencyKey) {
      this.idempotencyMap.set(`${dto.companyId}:${dto.idempotencyKey}`, voucherId);
    }

    await this.auditService.logEvent({
      userId,
      action: AuditAction.CREATE,
      entityType: 'Voucher',
      entityId: voucherId,
      details: {
        number: voucher.voucherNumber,
        type: voucher.voucherType,
        total: voucher.totalAmount,
        date: voucher.voucherDate
      }
    });

    return voucher;
  }

  async getVouchers(filter?: VoucherFilterDto): Promise<VoucherDto[]> {
    let list = Array.from(this.vouchers.values());

    if (filter) {
      if (filter.companyId) list = list.filter((v) => v.companyId === filter.companyId);
      if (filter.voucherType) list = list.filter((v) => v.voucherType === filter.voucherType);
      if (filter.startDate) list = list.filter((v) => v.voucherDate >= filter.startDate!);
      if (filter.endDate) list = list.filter((v) => v.voucherDate <= filter.endDate!);
      if (filter.search) {
        const q = filter.search.toLowerCase();
        list = list.filter(
          (v) =>
            v.voucherNumber.toLowerCase().includes(q) ||
            (v.referenceNo && v.referenceNo.toLowerCase().includes(q)) ||
            (v.narration && v.narration.toLowerCase().includes(q))
        );
      }
    }

    return list.sort((a, b) => b.voucherDate.localeCompare(a.voucherDate));
  }

  async getVoucherById(id: string): Promise<VoucherDto> {
    const v = this.vouchers.get(id);
    if (!v) throw new NotFoundException('Voucher not found');
    return v;
  }

  /**
   * Day Book Query: returns all accounting postings for a specific date or date range.
   */
  async getDayBook(companyId: string, startDate: string, endDate?: string): Promise<DayBookItemDto[]> {
    const end = endDate || startDate;
    const vouchers = await this.getVouchers({ companyId, startDate, endDate: end });

    return vouchers.map((v) => ({
      voucherId: v.id,
      voucherNumber: v.voucherNumber,
      voucherType: v.voucherType,
      voucherDate: v.voucherDate,
      particulars: v.lines.map((l) => `${l.ledgerName} (Dr: ${l.debit}, Cr: ${l.credit})`).join(' | '),
      totalDebit: v.totalAmount,
      totalCredit: v.totalAmount,
      narration: v.narration
    }));
  }

  /**
   * Ledger Statement Query: computes chronological running balance for any ledger account.
   */
  async getLedgerStatement(
    ledgerId: string,
    startDate?: string,
    endDate?: string
  ): Promise<{
    ledger: LedgerItem;
    openingBalance: string;
    totalDebitMovement: string;
    totalCreditMovement: string;
    closingBalance: string;
    lines: LedgerStatementLineDto[];
  }> {
    const ledger = await this.accountsService.getLedgerById(ledgerId);
    let runningBalance = new Decimal(ledger.openingBalance);

    let sumDr = new Decimal(0);
    let sumCr = new Decimal(0);

    const statementLines: LedgerStatementLineDto[] = [];
    const allVouchers = Array.from(this.vouchers.values()).sort((a, b) =>
      a.voucherDate.localeCompare(b.voucherDate)
    );

    // Roll forward opening balance for transactions prior to startDate
    if (startDate) {
      for (const v of allVouchers) {
        if (v.voucherDate >= startDate) break;
        const matchingLines = v.lines.filter((l) => l.ledgerId === ledgerId);
        for (const ml of matchingLines) {
          const dr = new Decimal(ml.debit);
          const cr = new Decimal(ml.credit);
          if (ledger.balanceType === 'DR') {
            runningBalance = runningBalance.add(dr).minus(cr);
          } else {
            runningBalance = runningBalance.add(cr).minus(dr);
          }
        }
      }
    }

    const effectiveOpening = runningBalance.toFixed(2);

    for (const v of allVouchers) {
      if (startDate && v.voucherDate < startDate) continue;
      if (endDate && v.voucherDate > endDate) continue;

      const matchingLines = v.lines.filter((l) => l.ledgerId === ledgerId);
      for (const matchingLine of matchingLines) {
        const dr = new Decimal(matchingLine.debit);
        const cr = new Decimal(matchingLine.credit);

        sumDr = sumDr.add(dr);
        sumCr = sumCr.add(cr);

        if (ledger.balanceType === 'DR') {
          runningBalance = runningBalance.add(dr).minus(cr);
        } else {
          runningBalance = runningBalance.add(cr).minus(dr);
        }

        statementLines.push({
          voucherId: v.id,
          voucherNumber: v.voucherNumber,
          voucherType: v.voucherType,
          date: v.voucherDate,
          particulars: matchingLine.narration || v.narration || `${v.voucherType} ${v.voucherNumber}`,
          debit: dr.toFixed(2),
          credit: cr.toFixed(2),
          runningBalance: runningBalance.abs().toFixed(2),
          balanceType: runningBalance.isNegative()
            ? ledger.balanceType === 'DR' ? 'CR' : 'DR'
            : ledger.balanceType
        });
      }
    }

    return {
      ledger,
      openingBalance: effectiveOpening,
      totalDebitMovement: sumDr.toFixed(2),
      totalCreditMovement: sumCr.toFixed(2),
      closingBalance: runningBalance.toFixed(2),
      lines: statementLines
    };
  }

  /**
   * Trial Balance Report: verifies that Total Debits == Total Credits across the entire company chart of accounts.
   */
  async getTrialBalance(companyId: string): Promise<{
    items: TrialBalanceItemDto[];
    totalDebit: string;
    totalCredit: string;
    isBalanced: boolean;
  }> {
    const ledgers = await this.accountsService.getAllLedgers(companyId);
    const groups = await this.accountsService.getLedgerGroups();

    const groupMap = new Map(groups.map((g) => [g.id, g]));

    let grandDebit = new Decimal(0);
    let grandCredit = new Decimal(0);

    const items: TrialBalanceItemDto[] = [];

    for (const l of ledgers) {
      const statement = await this.getLedgerStatement(l.id);
      const group = groupMap.get(l.groupId);

      const opDr = l.balanceType === 'DR' ? l.openingBalance : '0.00';
      const opCr = l.balanceType === 'CR' ? l.openingBalance : '0.00';

      const closingBal = new Decimal(statement.closingBalance);
      let clDr = '0.00';
      let clCr = '0.00';
      if (l.balanceType === 'DR') {
        if (closingBal.isNegative()) {
          clCr = closingBal.abs().toFixed(2);
        } else {
          clDr = closingBal.toFixed(2);
        }
      } else {
        if (closingBal.isNegative()) {
          clDr = closingBal.abs().toFixed(2);
        } else {
          clCr = closingBal.toFixed(2);
        }
      }

      grandDebit = grandDebit.add(new Decimal(clDr));
      grandCredit = grandCredit.add(new Decimal(clCr));

      items.push({
        ledgerId: l.id,
        ledgerCode: l.code,
        ledgerName: l.name,
        groupName: group?.name || 'General',
        category: group?.category || (l.balanceType === 'DR' ? 'ASSETS' as any : 'LIABILITIES' as any),
        openingDebit: opDr,
        openingCredit: opCr,
        movementDebit: statement.totalDebitMovement,
        movementCredit: statement.totalCreditMovement,
        closingDebit: clDr,
        closingCredit: clCr
      });
    }

    return {
      items,
      totalDebit: grandDebit.toFixed(2),
      totalCredit: grandCredit.toFixed(2),
      isBalanced: grandDebit.equals(grandCredit)
    };
  }

  /**
   * Bank Reconciliation (BRS): matches bank clearance date to book voucher.
   */
  async getBrsRecords(onlyUnreconciled = false): Promise<BrsRecordDto[]> {
    let list = Array.from(this.brsRecords.values());
    if (onlyUnreconciled) {
      list = list.filter((r) => !r.isReconciled);
    }
    return list;
  }

  async reconcileBrs(dto: MatchBrsDto, userId?: string): Promise<BrsRecordDto> {
    const record = Array.from(this.brsRecords.values()).find(
      (r) => r.voucherId === dto.voucherId
    );
    if (!record) {
      throw new NotFoundException('No pending bank reconciliation found for this voucher');
    }

    record.clearanceDate = dto.clearanceDate;
    record.statementDate = dto.statementDate || dto.clearanceDate;
    record.isReconciled = true;
    record.notes = dto.notes;

    await this.auditService.logEvent({
      userId,
      action: AuditAction.APPROVE,
      entityType: 'BankReconciliation',
      entityId: record.id,
      details: { voucherNumber: record.voucherNumber, clearanceDate: dto.clearanceDate }
    });

    return record;
  }

  async getBrsSummary(
    _companyId: string,
    bankLedgerId: string,
    startDate?: string,
    endDate?: string,
    statementBalance?: string
  ): Promise<BrsSummaryDto> {
    const ledger = await this.accountsService.getLedgerById(bankLedgerId);
    let records = Array.from(this.brsRecords.values()).filter(
      (r) => !r.bankLedgerId || r.bankLedgerId === bankLedgerId
    );
    if (startDate) records = records.filter((r) => r.voucherDate >= startDate);
    if (endDate) records = records.filter((r) => r.voucherDate <= endDate);

    let unclearedDeposits = new Decimal(0);
    let outstandingCheques = new Decimal(0);
    for (const r of records) {
      if (!r.isReconciled) {
        if (r.direction === 'WITHDRAWAL' || r.voucherType === VoucherType.PAYMENT) {
          outstandingCheques = outstandingCheques.plus(r.amount);
        } else {
          unclearedDeposits = unclearedDeposits.plus(r.amount);
        }
      }
    }

    const bookBal = new Decimal(ledger.currentBalance);
    const expectedBankBal = bookBal.plus(outstandingCheques).minus(unclearedDeposits);
    const stmtBal = statementBalance !== undefined && statementBalance !== ''
      ? new Decimal(statementBalance)
      : expectedBankBal;
    const diff = stmtBal.minus(expectedBankBal);

    return {
      bankLedgerId: ledger.id,
      bankLedgerName: ledger.name,
      bookBalance: bookBal.toFixed(2),
      bankStatementBalance: stmtBal.toFixed(2),
      unclearedDeposits: unclearedDeposits.toFixed(2),
      outstandingCheques: outstandingCheques.toFixed(2),
      reconciliationDifference: diff.toFixed(2),
      records: records.sort((a, b) => b.voucherDate.localeCompare(a.voucherDate))
    };
  }

  async getCashBook(companyId: string, startDate?: string, endDate?: string) {
    const ledgers = await this.accountsService.getAllLedgers(companyId);
    const cashLedger = ledgers.find((l) => l.groupId === '40000000-0000-0000-0000-000000000003');
    if (!cashLedger) {
      throw new NotFoundException('Cash-in-Hand ledger not found');
    }
    return this.getLedgerStatement(cashLedger.id, startDate, endDate);
  }

  async getBankBook(companyId: string, bankLedgerId?: string, startDate?: string, endDate?: string) {
    const ledgers = await this.accountsService.getAllLedgers(companyId);
    const bankLedgers = ledgers.filter((l) => l.groupId === '40000000-0000-0000-0000-000000000002');
    const target = bankLedgerId
      ? bankLedgers.find((b) => b.id === bankLedgerId) || bankLedgers[0]
      : bankLedgers[0];
    if (!target) {
      throw new NotFoundException('Bank ledger not found');
    }
    return this.getLedgerStatement(target.id, startDate, endDate);
  }

  async getCheques(companyId: string, status?: ChequeStatus): Promise<ChequeRecordDto[]> {
    let list = Array.from(this.cheques.values()).filter((c) => c.companyId === companyId);
    if (status) {
      list = list.filter((c) => c.status === status);
    }
    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }

  async updateChequeStatus(
    chequeId: string,
    status: ChequeStatus,
    userId?: string
  ): Promise<ChequeRecordDto> {
    const chq = this.cheques.get(chequeId);
    if (!chq) {
      throw new NotFoundException('Cheque record not found');
    }
    if (chq.status === ChequeStatus.BOUNCED) {
      throw new BadRequestException('A bounced cheque cannot change status. Record a new receipt/payment instead.');
    }
    if (status === ChequeStatus.BOUNCED) {
      throw new BadRequestException('Use the Cheque Bounce endpoint to reverse a bounced cheque.');
    }

    chq.status = status;
    if (status === ChequeStatus.CLEARED) {
      chq.clearedAt = new Date().toISOString();
      const brs = Array.from(this.brsRecords.values()).find((r) => r.voucherId === chq.voucherId);
      if (brs) {
        brs.isReconciled = true;
        brs.clearanceDate = new Date().toISOString().split('T')[0];
        brs.statementDate = brs.clearanceDate;
        brs.notes = `Cheque #${chq.chequeNumber} cleared`;
      }
    }

    await this.auditService.logEvent({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Cheque',
      entityId: chq.id,
      details: { chequeNumber: chq.chequeNumber, status }
    });
    return chq;
  }

  async bounceCheque(
    chequeId: string,
    reason: string,
    bounceCharges = '0.00',
    userId?: string
  ): Promise<{ cheque: ChequeRecordDto; reversalVoucher: VoucherDto }> {
    const chq = this.cheques.get(chequeId);
    if (!chq) {
      throw new NotFoundException('Cheque record not found');
    }
    if (chq.status === ChequeStatus.BOUNCED) {
      throw new BadRequestException('This cheque has already been marked as bounced and reversed.');
    }

    const origVoucher = await this.getVoucherById(chq.voucherId);
    await this.companyService.assertDateNotInLockedPeriod(origVoucher.companyId, new Date().toISOString().split('T')[0]);

    // Reverse every line of the original voucher atomically
    const reversalLines = origVoucher.lines.map((l) => ({
      ledgerId: l.ledgerId,
      debit: l.credit,
      credit: l.debit,
      narration: `Cheque Bounce Reversal (#${chq.chequeNumber}): ${reason}`
    }));

    const charges = new Decimal(bounceCharges || '0.00');
    if (charges.greaterThan(0) && chq.partyLedgerId) {
      const bankChgLedger = this.accountsService.getLedgerByCode(origVoucher.companyId, 'LED-EXP-BANKCHG');
      if (bankChgLedger) {
        reversalLines.push({
          ledgerId: chq.partyLedgerId,
          debit: charges.toFixed(2),
          credit: '0.00',
          narration: `Cheque bounce charges debited to party (#${chq.chequeNumber})`
        });
        reversalLines.push({
          ledgerId: bankChgLedger.id,
          debit: '0.00',
          credit: charges.toFixed(2),
          narration: `Bank bounce charges recovery (#${chq.chequeNumber})`
        });
      }
    }

    const reversalVoucher = await this.postVoucher(
      {
        companyId: origVoucher.companyId,
        financialYearId: origVoucher.financialYearId,
        voucherType: VoucherType.JOURNAL,
        voucherDate: new Date().toISOString().split('T')[0],
        narration: `Cheque Bounce Reversal for ${origVoucher.voucherNumber} (Cheque #${chq.chequeNumber}): ${reason}`,
        referenceNo: `BOUNCE-${chq.chequeNumber}`,
        idempotencyKey: `BOUNCE-${chq.id}`,
        lines: reversalLines
      },
      userId
    );

    chq.status = ChequeStatus.BOUNCED;
    chq.bouncedAt = new Date().toISOString();
    chq.bounceReason = reason;
    chq.bounceCharges = charges.toFixed(2);
    chq.reversalVoucherId = reversalVoucher.id;

    // Mark BRS record as reconciled/reversed so it doesn't hang as uncleared
    const brs = Array.from(this.brsRecords.values()).find((r) => r.voucherId === chq.voucherId);
    if (brs) {
      brs.isReconciled = true;
      brs.notes = `BOUNCED & REVERSED via ${reversalVoucher.voucherNumber}: ${reason}`;
    }

    await this.auditService.logEvent({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'ChequeBounce',
      entityId: chq.id,
      details: {
        chequeNumber: chq.chequeNumber,
        amount: chq.amount,
        reversalVoucherNumber: reversalVoucher.voucherNumber,
        reason
      }
    });

    return { cheque: chq, reversalVoucher };
  }
}
