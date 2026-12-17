import {
  Injectable,
  NotFoundException,
  BadRequestException
} from '@nestjs/common';
import {
  LedgerGroupType,
  AuditAction,
  BankAccountMasterDto,
  GstRateMasterDto
} from '@quarrybooks/shared';
import * as crypto from 'crypto';
import { CreateLedgerDto, ReconcileOpeningBalancesDto } from './dto/ledger.dto';
import { AuditService } from '../audit/audit.service';
import Decimal from 'decimal.js';

export interface LedgerGroupItem {
  id: string;
  code: string;
  name: string;
  category: LedgerGroupType;
  isSystem: boolean;
}

export interface LedgerItem {
  id: string;
  companyId: string;
  groupId: string;
  code: string;
  name: string;
  openingBalance: string;
  balanceType: 'DR' | 'CR';
  currentBalance: string;
  isActive: boolean;
}

@Injectable()
export class AccountsService {
  private groups: Map<string, LedgerGroupItem> = new Map();
  private ledgers: Map<string, LedgerItem> = new Map();
  private bankAccounts: Map<string, BankAccountMasterDto> = new Map();
  private gstRates: GstRateMasterDto[] = [];
  private usedLedgerIds: Set<string> = new Set();

  constructor(private readonly auditService: AuditService) {
    this.seedDefaultChartOfAccounts();
  }

  private seedDefaultChartOfAccounts() {
    const companyId = '50000000-0000-0000-0000-000000000001';

    const defaultGroups: LedgerGroupItem[] = [
      { id: '40000000-0000-0000-0000-000000000001', code: 'CURRENT_ASSETS', name: 'Current Assets', category: LedgerGroupType.ASSETS, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000002', code: 'BANK_ACCOUNTS', name: 'Bank Accounts', category: LedgerGroupType.ASSETS, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000003', code: 'CASH_IN_HAND', name: 'Cash-in-Hand', category: LedgerGroupType.ASSETS, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000004', code: 'SUNDRY_DEBTORS', name: 'Sundry Debtors (Customers)', category: LedgerGroupType.ASSETS, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000005', code: 'STOCK_IN_HAND', name: 'Stock-in-Hand', category: LedgerGroupType.ASSETS, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000006', code: 'FIXED_ASSETS', name: 'Fixed Assets (Crushing Plant & Machinery)', category: LedgerGroupType.ASSETS, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000007', code: 'CURRENT_LIABILITIES', name: 'Current Liabilities', category: LedgerGroupType.LIABILITIES, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000008', code: 'SUNDRY_CREDITORS', name: 'Sundry Creditors (Suppliers)', category: LedgerGroupType.LIABILITIES, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000009', code: 'DUTIES_AND_TAXES', name: 'Duties & Taxes (GST/TDS)', category: LedgerGroupType.LIABILITIES, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000010', code: 'CAPITAL_ACCOUNT', name: 'Capital Account (Partners)', category: LedgerGroupType.EQUITY, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000011', code: 'SALES_ACCOUNTS', name: 'Sales Accounts', category: LedgerGroupType.INCOME, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000012', code: 'DIRECT_INCOME', name: 'Direct Income', category: LedgerGroupType.INCOME, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000013', code: 'PURCHASE_ACCOUNTS', name: 'Purchase Accounts', category: LedgerGroupType.EXPENSES, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000014', code: 'DIRECT_EXPENSES', name: 'Direct Expenses (Diesel/Quarry/Plant)', category: LedgerGroupType.EXPENSES, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000015', code: 'INDIRECT_EXPENSES', name: 'Indirect Expenses / Administrative', category: LedgerGroupType.EXPENSES, isSystem: true }
    ];

    for (const g of defaultGroups) {
      this.groups.set(g.id, g);
    }

    const defaultLedgers: Partial<LedgerItem>[] = [
      {
        id: '90000000-0000-0000-0000-000000000001',
        groupId: '40000000-0000-0000-0000-000000000003',
        code: 'LED-CASH-01',
        name: 'Main Cash-in-Hand',
        openingBalance: '50000.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000002',
        groupId: '40000000-0000-0000-0000-000000000002',
        code: 'LED-BANK-SBI',
        name: 'State Bank of India — Current A/c 3892019482',
        openingBalance: '750000.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000003',
        groupId: '40000000-0000-0000-0000-000000000010',
        code: 'LED-CAP-JETTY',
        name: 'Jetty Satyanarayana Partner Capital A/c',
        openingBalance: '800000.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000004',
        groupId: '40000000-0000-0000-0000-000000000011',
        code: 'LED-SALES-AGG',
        name: 'Sales — Aggregates & Stone Products',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000005',
        groupId: '40000000-0000-0000-0000-000000000013',
        code: 'LED-PURCH-BOUL',
        name: 'Raw Boulder Purchases',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000006',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-CGST-OUT',
        name: 'Output CGST 2.5% Payable',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000007',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-SGST-OUT',
        name: 'Output SGST 2.5% Payable',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000008',
        groupId: '40000000-0000-0000-0000-000000000002',
        code: 'LED-BANK-HDFC',
        name: 'HDFC Bank — Cash Credit A/c 502000192837',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000009',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-IGST-OUT',
        name: 'Output IGST Payable',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000010',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-CGST-IN',
        name: 'Input CGST Credit',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000011',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-SGST-IN',
        name: 'Input SGST Credit',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000012',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-IGST-IN',
        name: 'Input IGST Credit',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000013',
        groupId: '40000000-0000-0000-0000-000000000009',
        code: 'LED-TAX-TDS-PAY',
        name: 'TDS Payable (Statutory)',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000014',
        groupId: '40000000-0000-0000-0000-000000000014',
        code: 'LED-EXP-DIESEL',
        name: 'Diesel & Fuel Expenses',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000015',
        groupId: '40000000-0000-0000-0000-000000000014',
        code: 'LED-EXP-POWER',
        name: 'Electricity & Crusher Power Tariff',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000016',
        groupId: '40000000-0000-0000-0000-000000000014',
        code: 'LED-EXP-REPAIR',
        name: 'Repairs & Crusher Maintenance',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000017',
        groupId: '40000000-0000-0000-0000-000000000014',
        code: 'LED-EXP-FREIGHT',
        name: 'Freight & Transportation Expenses',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000018',
        groupId: '40000000-0000-0000-0000-000000000014',
        code: 'LED-EXP-HIRE',
        name: 'Machinery & Tipper Hire Charges',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000019',
        groupId: '40000000-0000-0000-0000-000000000015',
        code: 'LED-EXP-BANKCHG',
        name: 'Bank Charges & Cheque Bounce Fees',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000020',
        groupId: '40000000-0000-0000-0000-000000000015',
        code: 'LED-EXP-ROUNDOFF',
        name: 'Invoice & Bill Round-Off',
        openingBalance: '0.00',
        balanceType: 'DR'
      },
      {
        id: '90000000-0000-0000-0000-000000000021',
        groupId: '40000000-0000-0000-0000-000000000012',
        code: 'LED-INC-FREIGHT',
        name: 'Freight & Loading Recovered',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000022',
        groupId: '40000000-0000-0000-0000-000000000007',
        code: 'LED-LIAB-CUSTADV',
        name: 'Customer Advances (On-Account)',
        openingBalance: '0.00',
        balanceType: 'CR'
      },
      {
        id: '90000000-0000-0000-0000-000000000023',
        groupId: '40000000-0000-0000-0000-000000000001',
        code: 'LED-ASSET-SUPPADV',
        name: 'Supplier Advances (Prepaid)',
        openingBalance: '0.00',
        balanceType: 'DR'
      }
    ];

    for (const item of defaultLedgers) {
      const led: LedgerItem = {
        id: item.id!,
        companyId,
        groupId: item.groupId!,
        code: item.code!,
        name: item.name!,
        openingBalance: item.openingBalance!,
        balanceType: item.balanceType!,
        currentBalance: item.openingBalance!,
        isActive: true
      };
      this.ledgers.set(led.id, led);
    }

    // Seed Bank Account Masters linked to Bank Ledgers
    const defaultBanks: BankAccountMasterDto[] = [
      {
        id: '91000000-0000-0000-0000-000000000001',
        companyId,
        ledgerId: '90000000-0000-0000-0000-000000000002',
        accountName: 'SBI Current A/c 3892019482',
        bankName: 'State Bank of India',
        accountNumber: '3892019482',
        ifscCode: 'SBIN0004821',
        branch: 'Rajamahendravaram Main',
        openingBalance: '750000.00',
        currentBalance: '750000.00',
        isActive: true
      },
      {
        id: '91000000-0000-0000-0000-000000000002',
        companyId,
        ledgerId: '90000000-0000-0000-0000-000000000008',
        accountName: 'HDFC Cash Credit A/c 502000192837',
        bankName: 'HDFC Bank',
        accountNumber: '502000192837',
        ifscCode: 'HDFC0001204',
        branch: 'Danavaipeta',
        openingBalance: '0.00',
        currentBalance: '0.00',
        isActive: true
      }
    ];
    for (const b of defaultBanks) {
      this.bankAccounts.set(b.id, b);
    }

    // Seed Standard GST Rate Masters
    this.gstRates = [
      { id: '30000000-0000-0000-0000-000000000001', code: 'GST_0', name: 'Exempt / Nil 0%', ratePercent: 0, cgstPercent: 0, sgstPercent: 0, igstPercent: 0 },
      { id: '30000000-0000-0000-0000-000000000002', code: 'GST_5', name: 'GST 5% (Crushed Stone / Boulders)', ratePercent: 5, cgstPercent: 2.5, sgstPercent: 2.5, igstPercent: 5 },
      { id: '30000000-0000-0000-0000-000000000003', code: 'GST_12', name: 'GST 12%', ratePercent: 12, cgstPercent: 6, sgstPercent: 6, igstPercent: 12 },
      { id: '30000000-0000-0000-0000-000000000004', code: 'GST_18', name: 'GST 18% (Transport / Spares / Services)', ratePercent: 18, cgstPercent: 9, sgstPercent: 9, igstPercent: 18 },
      { id: '30000000-0000-0000-0000-000000000005', code: 'GST_28', name: 'GST 28%', ratePercent: 28, cgstPercent: 14, sgstPercent: 14, igstPercent: 28 }
    ];
  }

  async getLedgerGroups(): Promise<LedgerGroupItem[]> {
    return Array.from(this.groups.values());
  }

  async getAllLedgers(companyId?: string): Promise<LedgerItem[]> {
    let list = Array.from(this.ledgers.values());
    if (companyId) {
      list = list.filter((l) => l.companyId === companyId);
    }
    return list;
  }

  async getLedgerById(id: string): Promise<LedgerItem> {
    const l = this.ledgers.get(id);
    if (!l) throw new NotFoundException('Ledger account not found');
    return l;
  }

  async createLedger(dto: CreateLedgerDto, userId?: string): Promise<LedgerItem> {
    const codeExists = Array.from(this.ledgers.values()).some(
      (l) => l.companyId === dto.companyId && l.code.toLowerCase() === dto.code.trim().toLowerCase()
    );
    if (codeExists) {
      throw new BadRequestException(`Ledger code '${dto.code}' already exists. Please use a unique code.`);
    }

    const nameExists = Array.from(this.ledgers.values()).some(
      (l) => l.companyId === dto.companyId && l.name.toLowerCase() === dto.name.trim().toLowerCase()
    );
    if (nameExists) {
      throw new BadRequestException(`A ledger named '${dto.name.trim()}' already exists.`);
    }

    if (!this.groups.has(dto.groupId)) {
      throw new BadRequestException('Selected ledger group does not exist.');
    }

    const opBal = new Decimal(dto.openingBalance || '0.00');
    if (opBal.isNegative()) {
      throw new BadRequestException('Opening balance amount cannot be negative');
    }

    const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
    const ledger: LedgerItem = {
      id,
      companyId: dto.companyId,
      groupId: dto.groupId,
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      openingBalance: opBal.toFixed(2),
      balanceType: dto.balanceType || 'DR',
      currentBalance: opBal.toFixed(2),
      isActive: true
    };

    this.ledgers.set(id, ledger);

    await this.auditService.logEvent({
      userId,
      action: AuditAction.CREATE,
      entityType: 'Ledger',
      entityId: id,
      details: { code: ledger.code, name: ledger.name }
    });

    return ledger;
  }

  /**
   * Reconciles opening balances across all ledgers.
   * Invariant: Total Debits must equal Total Credits.
   */
  async reconcileOpeningBalances(
    dto: ReconcileOpeningBalancesDto,
    userId?: string
  ): Promise<{
    reconciled: boolean;
    totalDebits: string;
    totalCredits: string;
    difference: string;
    itemCount: number;
  }> {
    let sumDebits = new Decimal(0);
    let sumCredits = new Decimal(0);

    for (const item of dto.items) {
      const amt = new Decimal(item.amount);
      if (amt.isNegative()) {
        throw new BadRequestException(`Opening balance for ledger ${item.ledgerId} cannot be negative`);
      }

      if (item.balanceType === 'DR') {
        sumDebits = sumDebits.add(amt);
      } else if (item.balanceType === 'CR') {
        sumCredits = sumCredits.add(amt);
      }
    }

    const diff = sumDebits.minus(sumCredits).abs();

    if (!sumDebits.equals(sumCredits)) {
      throw new BadRequestException(
        `Opening balances do not balance! Total Debits (₹${sumDebits.toFixed(
          2
        )}) does not equal Total Credits (₹${sumCredits.toFixed(
          2
        )}). Out-of-balance difference: ₹${diff.toFixed(2)}`
      );
    }

    // Apply opening balances to ledgers
    for (const item of dto.items) {
      const led = this.ledgers.get(item.ledgerId);
      if (led) {
        led.openingBalance = new Decimal(item.amount).toFixed(2);
        led.balanceType = item.balanceType;
        led.currentBalance = led.openingBalance;
      }
    }

    await this.auditService.logEvent({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'OpeningBalances',
      details: {
        totalDebits: sumDebits.toFixed(2),
        totalCredits: sumCredits.toFixed(2),
        itemsReconciled: dto.items.length
      }
    });

    return {
      reconciled: true,
      totalDebits: sumDebits.toFixed(2),
      totalCredits: sumCredits.toFixed(2),
      difference: '0.00',
      itemCount: dto.items.length
    };
  }

  markLedgerUsed(ledgerId: string): void {
    this.usedLedgerIds.add(ledgerId);
  }

  isLedgerUsed(ledgerId: string): boolean {
    return this.usedLedgerIds.has(ledgerId);
  }

  async deleteLedger(id: string, userId?: string): Promise<{ deleted: boolean }> {
    const ledger = await this.getLedgerById(id);
    if (this.usedLedgerIds.has(id)) {
      throw new BadRequestException(
        `Cannot delete ledger '${ledger.name}' because it has already been used in accounting transactions.`
      );
    }
    if (new Decimal(ledger.openingBalance).greaterThan(0)) {
      throw new BadRequestException(
        `Cannot delete ledger '${ledger.name}' while it has a non-zero opening balance.`
      );
    }
    this.ledgers.delete(id);
    await this.auditService.logEvent({
      userId,
      action: AuditAction.DELETE,
      entityType: 'Ledger',
      entityId: id,
      details: { code: ledger.code, name: ledger.name }
    });
    return { deleted: true };
  }

  getLedgerByCode(companyId: string, code: string): LedgerItem | undefined {
    return Array.from(this.ledgers.values()).find(
      (l) => l.companyId === companyId && l.code.toUpperCase() === code.toUpperCase()
    );
  }

  async getOrCreatePartyLedger(
    companyId: string,
    partyCode: string,
    partyName: string,
    partyType: 'CUSTOMER' | 'SUPPLIER' | 'TRANSPORTER',
    openingBalance = '0.00',
    balanceType?: 'DR' | 'CR'
  ): Promise<LedgerItem> {
    const existing = this.getLedgerByCode(companyId, partyCode);
    if (existing) return existing;

    const isDebtor = partyType === 'CUSTOMER';
    const groupId = isDebtor
      ? '40000000-0000-0000-0000-000000000004' // SUNDRY_DEBTORS
      : '40000000-0000-0000-0000-000000000008'; // SUNDRY_CREDITORS

    const opBal = new Decimal(openingBalance || '0.00');
    const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
    const ledger: LedgerItem = {
      id,
      companyId,
      groupId,
      code: partyCode.trim().toUpperCase(),
      name: partyName.trim(),
      openingBalance: opBal.toFixed(2),
      balanceType: balanceType || (isDebtor ? 'DR' : 'CR'),
      currentBalance: opBal.toFixed(2),
      isActive: true
    };
    this.ledgers.set(id, ledger);
    return ledger;
  }

  async getBankAccounts(companyId?: string): Promise<BankAccountMasterDto[]> {
    let list = Array.from(this.bankAccounts.values());
    if (companyId) {
      list = list.filter((b) => b.companyId === companyId);
    }
    return list.map((b) => {
      const ledger = this.ledgers.get(b.ledgerId);
      return {
        ...b,
        currentBalance: ledger ? ledger.currentBalance : b.currentBalance
      };
    });
  }

  async createBankAccount(
    dto: {
      companyId: string;
      accountName: string;
      bankName: string;
      accountNumber: string;
      ifscCode: string;
      branch?: string;
      openingBalance?: string;
    },
    userId?: string
  ): Promise<BankAccountMasterDto> {
    const dupAcc = Array.from(this.bankAccounts.values()).some(
      (b) => b.companyId === dto.companyId && b.accountNumber === dto.accountNumber.trim()
    );
    if (dupAcc) {
      throw new BadRequestException(`Bank account number '${dto.accountNumber}' already exists.`);
    }

    const code = `LED-BANK-${dto.accountNumber.slice(-4)}-${Math.floor(Math.random() * 90 + 10)}`;
    const ledger = await this.createLedger(
      {
        companyId: dto.companyId,
        groupId: '40000000-0000-0000-0000-000000000002', // BANK_ACCOUNTS
        code,
        name: `${dto.bankName.trim()} — ${dto.accountName.trim()} (${dto.accountNumber.slice(-4)})`,
        openingBalance: dto.openingBalance || '0.00',
        balanceType: 'DR'
      },
      userId
    );

    const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
    const bank: BankAccountMasterDto = {
      id,
      companyId: dto.companyId,
      ledgerId: ledger.id,
      accountName: dto.accountName.trim(),
      bankName: dto.bankName.trim(),
      accountNumber: dto.accountNumber.trim(),
      ifscCode: dto.ifscCode.trim().toUpperCase(),
      branch: dto.branch?.trim(),
      openingBalance: ledger.openingBalance,
      currentBalance: ledger.currentBalance,
      isActive: true
    };
    this.bankAccounts.set(id, bank);
    return bank;
  }

  async getGstRates(): Promise<GstRateMasterDto[]> {
    return this.gstRates;
  }
}
