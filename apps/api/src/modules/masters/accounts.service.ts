import {
  Injectable,
  NotFoundException,
  BadRequestException
} from '@nestjs/common';
import { LedgerGroupType, AuditAction } from '@quarrybooks/shared';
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
      { id: '40000000-0000-0000-0000-000000000013', code: 'PURCHASE_ACCOUNTS', name: 'Purchase Accounts', category: LedgerGroupType.EXPENSES, isSystem: true },
      { id: '40000000-0000-0000-0000-000000000014', code: 'DIRECT_EXPENSES', name: 'Direct Expenses (Diesel/Quarry/Plant)', category: LedgerGroupType.EXPENSES, isSystem: true }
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
    const exists = Array.from(this.ledgers.values()).some(
      (l) => l.companyId === dto.companyId && l.code.toLowerCase() === dto.code.toLowerCase()
    );
    if (exists) {
      throw new BadRequestException(`Ledger code '${dto.code}' already exists`);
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
}
