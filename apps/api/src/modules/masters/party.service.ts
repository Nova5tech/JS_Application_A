import {
  Injectable,
  BadRequestException,
  NotFoundException
} from '@nestjs/common';
import {
  PartyDto,
  PartyType,
  AuditAction,
  normalizeGSTIN,
  normalizePAN
} from '@quarrybooks/shared';
import { CreatePartyDto } from './dto/party.dto';
import { AuditService } from '../audit/audit.service';
import Decimal from 'decimal.js';

@Injectable()
export class PartyService {
  private parties: Map<string, PartyDto> = new Map();

  constructor(private readonly auditService: AuditService) {
    this.seedDefaultParties();
  }

  private seedDefaultParties() {
    const sampleCustomer: PartyDto = {
      id: '70000000-0000-0000-0000-000000000001',
      companyId: '50000000-0000-0000-0000-000000000001',
      partyType: PartyType.CUSTOMER,
      partyCode: 'CUST-001',
      name: 'Sri Venkateswara Constructions',
      tradeName: 'SVC Projects Ltd',
      gstin: '37AABCS1429B1ZB',
      pan: 'AABCS1429B',
      stateCode: '37',
      contactPerson: 'Mr. N. Ramanayya',
      phone: '+91 94401 88990',
      email: 'billing@svcconstructions.com',
      billingAddress: 'NH-16 Highway Junction, Vijayawada, AP',
      deliverySite: 'Bypass Flyover Project, Site 2',
      creditLimit: '1000000.00',
      creditDays: 30,
      openingBalance: '450000.00',
      balanceType: 'DR',
      currentBalance: '450000.00',
      isActive: true
    };

    const sampleSupplier: PartyDto = {
      id: '70000000-0000-0000-0000-000000000002',
      companyId: '50000000-0000-0000-0000-000000000001',
      partyType: PartyType.SUPPLIER,
      partyCode: 'SUPP-001',
      name: 'Sri Lakshmi Stone Quarry Suppliers',
      tradeName: 'Lakshmi Mines',
      gstin: '37AABSL8821C1ZH',
      pan: 'AABSL8821C',
      stateCode: '37',
      contactPerson: 'K. Subba Rao',
      phone: '+91 98488 22334',
      email: 'lakshmimines@gmail.com',
      billingAddress: 'Hill Quarry Zone, Mining Sector 4, AP',
      creditLimit: '2000000.00',
      creditDays: 45,
      openingBalance: '280000.00',
      balanceType: 'CR',
      currentBalance: '280000.00',
      isActive: true
    };

    this.parties.set(sampleCustomer.id, sampleCustomer);
    this.parties.set(sampleSupplier.id, sampleSupplier);
  }

  async getAllParties(type?: PartyType, search?: string): Promise<PartyDto[]> {
    let list = Array.from(this.parties.values());

    if (type) {
      list = list.filter((p) => p.partyType === type);
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.partyCode.toLowerCase().includes(q) ||
          (p.gstin && p.gstin.toLowerCase().includes(q))
      );
    }

    return list;
  }

  async getPartyById(id: string): Promise<PartyDto> {
    const party = this.parties.get(id);
    if (!party) throw new NotFoundException('Party master record not found');
    return party;
  }

  async createParty(dto: CreatePartyDto, userId?: string): Promise<PartyDto> {
    // 1. Resolve or auto-generate Party Code
    let partyCode = dto.partyCode?.trim().toUpperCase();
    if (!partyCode) {
      const prefix =
        dto.partyType === PartyType.CUSTOMER
          ? 'CUST'
          : dto.partyType === PartyType.SUPPLIER
          ? 'SUPP'
          : 'TRANS';
      const existingCount = Array.from(this.parties.values()).filter(
        (p) => p.partyType === dto.partyType
      ).length;
      let seq = existingCount + 1;
      partyCode = `${prefix}-${String(seq).padStart(3, '0')}`;
      while (
        Array.from(this.parties.values()).some(
          (p) => p.companyId === dto.companyId && p.partyCode === partyCode
        )
      ) {
        seq++;
        partyCode = `${prefix}-${String(seq).padStart(3, '0')}`;
      }
    }

    // 2. Validate partyCode uniqueness within company
    const exists = Array.from(this.parties.values()).some(
      (p) =>
        p.companyId === dto.companyId &&
        p.partyCode.toLowerCase() === partyCode.toLowerCase()
    );
    if (exists) {
      throw new BadRequestException(`Party code '${partyCode}' already exists`);
    }

    // 3. Normalize GSTIN and PAN
    const gstin = dto.gstin ? normalizeGSTIN(dto.gstin) : undefined;
    const pan = dto.pan
      ? normalizePAN(dto.pan)
      : gstin && gstin.length >= 12
      ? gstin.substring(2, 12)
      : undefined;

    // Cross-field GSTIN vs PAN consistency check
    if (gstin && pan && gstin.length >= 12) {
      const embeddedPan = gstin.substring(2, 12);
      if (embeddedPan !== pan) {
        throw new BadRequestException(
          `PAN '${pan}' does not match embedded PAN '${embeddedPan}' in GSTIN '${gstin}'`
        );
      }
    }

    const stateCode = gstin && gstin.length >= 2 ? gstin.substring(0, 2) : undefined;

    // 4. Decimal validation on credit limit
    const creditLimitDecimal = new Decimal(dto.creditLimit || '0.00');
    if (creditLimitDecimal.isNegative()) {
      throw new BadRequestException('Credit limit cannot be negative');
    }

    const openingBalanceDecimal = new Decimal(dto.openingBalance || '0.00');

    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2);

    const party: PartyDto = {
      id,
      companyId: dto.companyId,
      partyType: dto.partyType,
      partyCode,
      name: dto.name.trim(),
      tradeName: dto.tradeName?.trim(),
      gstin,
      pan,
      stateCode,
      contactPerson: dto.contactPerson?.trim(),
      phone: dto.phone.trim(),
      email: dto.email?.trim(),
      billingAddress: dto.billingAddress?.trim(),
      deliverySite: dto.deliverySite?.trim(),
      creditLimit: creditLimitDecimal.toFixed(2),
      creditDays: dto.creditDays !== undefined ? dto.creditDays : 30,
      openingBalance: openingBalanceDecimal.toFixed(2),
      balanceType:
        dto.balanceType || (dto.partyType === PartyType.CUSTOMER ? 'DR' : 'CR'),
      currentBalance: openingBalanceDecimal.toFixed(2),
      isActive: dto.isActive !== undefined ? dto.isActive : true
    };

    this.parties.set(id, party);

    await this.auditService.logEvent({
      userId,
      action: AuditAction.CREATE,
      entityType: 'Party',
      entityId: id,
      details: { code: party.partyCode, name: party.name, type: party.partyType }
    });

    return party;
  }

  async updateParty(
    id: string,
    dto: Partial<CreatePartyDto>,
    userId?: string
  ): Promise<PartyDto> {
    const party = await this.getPartyById(id);

    if (dto.creditLimit) {
      const dec = new Decimal(dto.creditLimit);
      if (dec.isNegative()) throw new BadRequestException('Credit limit cannot be negative');
      party.creditLimit = dec.toFixed(2);
    }

    if (dto.name) party.name = dto.name.trim();
    if (dto.tradeName !== undefined) party.tradeName = dto.tradeName;

    if (dto.gstin !== undefined) {
      party.gstin = dto.gstin ? normalizeGSTIN(dto.gstin) : undefined;
      party.stateCode =
        party.gstin && party.gstin.length >= 2 ? party.gstin.substring(0, 2) : undefined;
      if (party.gstin && !dto.pan) {
        party.pan = party.gstin.substring(2, 12);
      }
    }

    if (dto.pan !== undefined) {
      const pan = dto.pan ? normalizePAN(dto.pan) : undefined;
      if (party.gstin && pan && party.gstin.length >= 12) {
        const embeddedPan = party.gstin.substring(2, 12);
        if (embeddedPan !== pan) {
          throw new BadRequestException(
            `PAN '${pan}' does not match embedded PAN '${embeddedPan}' in GSTIN '${party.gstin}'`
          );
        }
      }
      party.pan = pan;
    }

    if (dto.phone) party.phone = dto.phone.trim();
    if (dto.email !== undefined) party.email = dto.email;
    if (dto.billingAddress !== undefined) party.billingAddress = dto.billingAddress;
    if (dto.deliverySite !== undefined) party.deliverySite = dto.deliverySite;
    if (dto.creditDays !== undefined) party.creditDays = dto.creditDays;
    if (dto.isActive !== undefined) party.isActive = dto.isActive;

    this.parties.set(id, party);

    await this.auditService.logEvent({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Party',
      entityId: id,
      details: { updatedFields: Object.keys(dto) }
    });

    return party;
  }
}
