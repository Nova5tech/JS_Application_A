import { Injectable, BadRequestException, NotFoundException, MessageEvent } from '@nestjs/common';
import Decimal from 'decimal.js';
import * as crypto from 'crypto';
import { Subject, interval, merge, Observable } from 'rxjs';
import { map, filter } from 'rxjs/operators';
import {
  WeighmentTicketDto,
  WeighbridgeMode,
  MeasurementBasis,
  VehicleSettingsDto,
  TripStatus,
  AuditAction
} from '@quarrybooks/shared';
import {
  CreateWeighmentDto,
  CreateExternalSlipDto,
  CreateManualQuantityDto,
  UpdateVehicleSettingsDto,
  SaveLiveSlipDto
} from './dto/weighbridge.dto';
import { AuditService } from '../audit/audit.service';
import { VehiclesService } from '../vehicles/vehicles.service';

export interface LiveWeighbridgeReading {
  gateId: string;
  gateName: string;
  weightKg: number;
  weightMt: number;
  stability: 'ST' | 'US';
  mode: 'GS' | 'NT' | 'TR';
  rawPacket: string;
  gatewayStatus: 'ONLINE' | 'OFFLINE';
  source: 'IOT_HTTPD' | 'SIMULATOR';
  updatedAt: string;
}

@Injectable()
export class WeighbridgeService {
  private tickets: Map<string, WeighmentTicketDto> = new Map();
  private settings: Map<string, VehicleSettingsDto> = new Map();
  private ticketCounter = 1;
  private liveReadings: Map<string, { reading: LiveWeighbridgeReading; lastPacketMs: number }> = new Map();
  private liveEvents$ = new Subject<LiveWeighbridgeReading>();
  private readonly gatewayTimeoutMs = 10000;

  constructor(
    private readonly auditService: AuditService,
    private readonly vehiclesService: VehiclesService
  ) {
    this.seedDefaultSettings();
  }

  private seedDefaultSettings() {
    const defaultCompanyId = '50000000-0000-0000-0000-000000000001';
    this.settings.set(defaultCompanyId, {
      companyId: defaultCompanyId,
      activeWeighbridgeMode: WeighbridgeMode.ON_SITE,
      tareTolerancePercent: 2.0,
      turnaroundThresholdMinutes: 60,
      gatePassPrefix: 'GP-',
      allowManualOverride: true,
      hardwareIntegrationEnabled: false,
      updatedAt: new Date().toISOString(),
      updatedBy: 'System Administrator'
    });
  }

  // --- WEIGHBRIDGE SETTINGS ---

  async getSettings(companyId: string): Promise<VehicleSettingsDto> {
    let setting = this.settings.get(companyId);
    if (!setting) {
      setting = {
        companyId,
        activeWeighbridgeMode: WeighbridgeMode.ON_SITE,
        tareTolerancePercent: 2.0,
        turnaroundThresholdMinutes: 60,
        gatePassPrefix: 'GP-',
        allowManualOverride: true,
        hardwareIntegrationEnabled: false,
        updatedAt: new Date().toISOString(),
        updatedBy: 'System Administrator'
      };
      this.settings.set(companyId, setting);
    }
    return setting;
  }

  async updateSettings(dto: UpdateVehicleSettingsDto, user?: any): Promise<VehicleSettingsDto> {
    const current = await this.getSettings(dto.companyId);
    const updated: VehicleSettingsDto = {
      ...current,
      ...dto,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.name || 'Administrator'
    };

    this.settings.set(dto.companyId, updated);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Administrator',
      action: AuditAction.UPDATE,
      entityType: 'WEIGHBRIDGE_SETTINGS',
      entityId: dto.companyId,
      details: {
        previousMode: current.activeWeighbridgeMode,
        newMode: updated.activeWeighbridgeMode,
        tareTolerancePercent: updated.tareTolerancePercent
      }
    });

    return updated;
  }

  // --- MODE A: ON-SITE WEIGHBRIDGE ---

  async recordOnSiteWeighment(dto: CreateWeighmentDto, user?: any): Promise<WeighmentTicketDto> {
    if (dto.grossWeightMt < dto.tareWeightMt) {
      throw new BadRequestException(
        `Gross weight (${dto.grossWeightMt} MT) cannot be less than Tare weight (${dto.tareWeightMt} MT).`
      );
    }

    const netWeightMt = new Decimal(dto.grossWeightMt)
      .minus(dto.tareWeightMt)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();

    const ticketSeq = String(this.ticketCounter++).padStart(4, '0');
    const ticketNumber = `WT-${new Date().getFullYear()}-${ticketSeq}`;

    const ticket: WeighmentTicketDto = {
      id: crypto.randomUUID(),
      ticketNumber,
      companyId: dto.companyId,
      tripId: dto.tripId,
      vehicleNumber: dto.vehicleNumber.toUpperCase(),
      mode: WeighbridgeMode.ON_SITE,
      measurementBasis: MeasurementBasis.ELECTRONIC_WEIGHBRIDGE,
      grossWeightMt: dto.grossWeightMt,
      tareWeightMt: dto.tareWeightMt,
      netWeightMt,
      weighbridgeOperatorName: dto.weighbridgeOperatorName || user?.name || 'Weighbridge Operator',
      ticketTimestamp: new Date().toISOString(),
      isManualReading: dto.isManualReading ?? true
    };

    this.tickets.set(ticket.id, ticket);

    // Update associated gate trip
    await this.vehiclesService.updateTripWeighment(dto.tripId, {
      grossWeightMt: dto.grossWeightMt,
      tareWeightMt: dto.tareWeightMt,
      netWeightMt,
      weighmentTicketId: ticket.id,
      measurementMode: WeighbridgeMode.ON_SITE,
      status: TripStatus.QUANTITY_VERIFIED
    });

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Weighbridge Operator',
      action: AuditAction.CREATE,
      entityType: 'WEIGHMENT_TICKET',
      entityId: ticket.id,
      details: { ticketNumber, mode: 'ON_SITE', netWeightMt }
    });

    return ticket;
  }

  // --- MODE B: EXTERNAL WEIGHBRIDGE ---

  async recordExternalSlip(dto: CreateExternalSlipDto, user?: any): Promise<WeighmentTicketDto> {
    if (dto.grossWeightMt < dto.tareWeightMt) {
      throw new BadRequestException(
        `Gross weight (${dto.grossWeightMt} MT) cannot be less than Tare weight (${dto.tareWeightMt} MT) on external slip.`
      );
    }

    const netWeightMt = new Decimal(dto.grossWeightMt)
      .minus(dto.tareWeightMt)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();

    const ticketSeq = String(this.ticketCounter++).padStart(4, '0');
    const ticketNumber = `EXT-${new Date().getFullYear()}-${ticketSeq}`;

    const ticket: WeighmentTicketDto = {
      id: crypto.randomUUID(),
      ticketNumber,
      companyId: dto.companyId,
      tripId: dto.tripId,
      vehicleNumber: dto.vehicleNumber.toUpperCase(),
      mode: WeighbridgeMode.EXTERNAL,
      measurementBasis: MeasurementBasis.EXTERNAL_SLIP,
      grossWeightMt: dto.grossWeightMt,
      tareWeightMt: dto.tareWeightMt,
      netWeightMt,
      externalWeighbridgeName: dto.externalWeighbridgeName,
      externalSlipNumber: dto.externalSlipNumber,
      externalSlipDate: dto.externalSlipDate,
      weighbridgeOperatorName: dto.weighbridgeOperatorName || user?.name || 'Gate Operator',
      ticketTimestamp: new Date().toISOString(),
      isManualReading: true
    };

    this.tickets.set(ticket.id, ticket);

    await this.vehiclesService.updateTripWeighment(dto.tripId, {
      grossWeightMt: dto.grossWeightMt,
      tareWeightMt: dto.tareWeightMt,
      netWeightMt,
      weighmentTicketId: ticket.id,
      measurementMode: WeighbridgeMode.EXTERNAL,
      status: TripStatus.QUANTITY_VERIFIED
    });

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Operator',
      action: AuditAction.CREATE,
      entityType: 'EXTERNAL_WEIGHMENT_SLIP',
      entityId: ticket.id,
      details: {
        ticketNumber,
        externalWeighbridge: dto.externalWeighbridgeName,
        slipNumber: dto.externalSlipNumber,
        netWeightMt
      }
    });

    return ticket;
  }

  // --- MODE C: MANUAL QUANTITY ENTRY ---

  async recordManualQuantity(dto: CreateManualQuantityDto, user?: any): Promise<WeighmentTicketDto> {
    let netWeightMt: number;
    let basis = dto.measurementBasis;

    const uomUpper = dto.manualUom.trim().toUpperCase();
    if (uomUpper === 'BRASS') {
      // 1 Brass = 100 CFT = 4.00 MT
      netWeightMt = new Decimal(dto.manualQuantity).times(4.00).toNumber();
      basis = MeasurementBasis.MANUAL_VOLUMETRIC_BRASS;
    } else if (uomUpper === 'CFT') {
      // 100 CFT = 4.00 MT => 1 CFT = 0.04 MT
      netWeightMt = new Decimal(dto.manualQuantity).div(100).times(4.00).toNumber();
      basis = MeasurementBasis.MANUAL_VOLUMETRIC_CFT;
    } else {
      netWeightMt = Number(dto.manualQuantity);
      basis = MeasurementBasis.MANUAL_ESTIMATED_MT;
    }

    const ticketSeq = String(this.ticketCounter++).padStart(4, '0');
    const ticketNumber = `MQ-${new Date().getFullYear()}-${ticketSeq}`;

    const ticket: WeighmentTicketDto = {
      id: crypto.randomUUID(),
      ticketNumber,
      companyId: dto.companyId,
      tripId: dto.tripId,
      vehicleNumber: dto.vehicleNumber.toUpperCase(),
      mode: WeighbridgeMode.MANUAL,
      measurementBasis: basis,
      netWeightMt: Number(netWeightMt.toFixed(2)),
      manualUom: uomUpper,
      manualQuantity: dto.manualQuantity,
      manualApprovedBy: dto.manualApprovedBy,
      manualReason: dto.manualReason,
      weighbridgeOperatorName: user?.name || dto.manualApprovedBy,
      ticketTimestamp: new Date().toISOString(),
      isManualReading: true
    };

    this.tickets.set(ticket.id, ticket);

    await this.vehiclesService.updateTripWeighment(dto.tripId, {
      netWeightMt: ticket.netWeightMt,
      weighmentTicketId: ticket.id,
      measurementMode: WeighbridgeMode.MANUAL,
      status: TripStatus.QUANTITY_VERIFIED
    });

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || dto.manualApprovedBy,
      action: AuditAction.CREATE,
      entityType: 'MANUAL_QUANTITY_DECLARATION',
      entityId: ticket.id,
      details: {
        ticketNumber,
        declaredQty: dto.manualQuantity,
        declaredUom: uomUpper,
        calculatedMt: ticket.netWeightMt,
        approvedBy: dto.manualApprovedBy
      }
    });

    return ticket;
  }

  async getTicketById(id: string): Promise<WeighmentTicketDto> {
    const t = this.tickets.get(id);
    if (!t) throw new NotFoundException('Weighment ticket not found');
    return t;
  }

  async getTickets(companyId: string, tripId?: string): Promise<WeighmentTicketDto[]> {
    let list = Array.from(this.tickets.values()).filter(t => t.companyId === companyId);
    if (tripId) {
      list = list.filter(t => t.tripId === tripId);
    }
    return list.sort((a, b) => new Date(b.ticketTimestamp).getTime() - new Date(a.ticketTimestamp).getTime());
  }

  // --- IOT WEIGHBRIDGE GATEWAY LIVE INGESTION & STREAMING ---

  parseRawIndicatorPacket(rawInput: string): {
    weightKg: number;
    weightMt: number;
    stability: 'ST' | 'US';
    mode: 'GS' | 'NT' | 'TR';
  } {
    const raw = (rawInput || '').trim();
    if (!raw) {
      throw new BadRequestException('Empty weighbridge indicator packet');
    }

    const upper = raw.toUpperCase();
    const stability: 'ST' | 'US' = upper.includes('US') ? 'US' : 'ST';
    let mode: 'GS' | 'NT' | 'TR' = 'GS';
    if (upper.includes('NT')) mode = 'NT';
    else if (upper.includes('TR')) mode = 'TR';

    // Extract signed numeric value (handles e.g. "ST,GS,+0024850kg", "US,GS, 18420.5 kg", "24850")
    const match = raw.match(/[+-]?\d+(?:\.\d+)?/);
    if (!match) {
      throw new BadRequestException(`Unable to parse numeric weight from packet: "${raw}"`);
    }

    const parsed = Math.max(0, Math.round(parseFloat(match[0])));
    const weightMt = Number(new Decimal(parsed).div(1000).toFixed(3));

    return {
      weightKg: parsed,
      weightMt,
      stability,
      mode
    };
  }

  ingestIotReading(
    raw: string,
    gateId = 'gate-1',
    source: 'IOT_HTTPD' | 'SIMULATOR' = 'IOT_HTTPD'
  ): LiveWeighbridgeReading {
    const parsed = this.parseRawIndicatorPacket(raw);
    const now = Date.now();
    const reading: LiveWeighbridgeReading = {
      gateId,
      gateName: gateId === 'gate-1' ? 'Weighbridge Gate #1' : `Weighbridge ${gateId}`,
      weightKg: parsed.weightKg,
      weightMt: parsed.weightMt,
      stability: parsed.stability,
      mode: parsed.mode,
      rawPacket: raw.trim(),
      gatewayStatus: 'ONLINE',
      source,
      updatedAt: new Date(now).toISOString()
    };

    this.liveReadings.set(gateId, { reading, lastPacketMs: now });
    this.liveEvents$.next(reading);
    return reading;
  }

  getLiveReading(gateId = 'gate-1'): LiveWeighbridgeReading {
    const entry = this.liveReadings.get(gateId);
    if (!entry) {
      return {
        gateId,
        gateName: gateId === 'gate-1' ? 'Weighbridge Gate #1' : `Weighbridge ${gateId}`,
        weightKg: 0,
        weightMt: 0,
        stability: 'ST',
        mode: 'GS',
        rawPacket: 'NO_SIGNAL',
        gatewayStatus: 'OFFLINE',
        source: 'IOT_HTTPD',
        updatedAt: new Date().toISOString()
      };
    }

    const isOnline = Date.now() - entry.lastPacketMs <= this.gatewayTimeoutMs;
    return {
      ...entry.reading,
      gatewayStatus: isOnline ? 'ONLINE' : 'OFFLINE'
    };
  }

  getLiveStream$(gateId = 'gate-1'): Observable<MessageEvent> {
    const liveUpdates$ = this.liveEvents$.pipe(
      filter((r) => r.gateId === gateId),
      map((r) => ({ data: r } as MessageEvent))
    );

    const heartbeat$ = interval(2000).pipe(
      map(() => ({ data: this.getLiveReading(gateId) } as MessageEvent))
    );

    return merge(liveUpdates$, heartbeat$);
  }

  async saveLiveReadingSlip(dto: SaveLiveSlipDto, user?: any): Promise<WeighmentTicketDto> {
    const gateId = dto.gateId || 'gate-1';
    const live = this.getLiveReading(gateId);
    const grossKg = dto.grossWeightKg !== undefined ? dto.grossWeightKg : live.weightKg;
    const tareKg = dto.tareWeightKg !== undefined ? dto.tareWeightKg : 0;

    if (grossKg <= 0) {
      throw new BadRequestException('Cannot save weighment slip with 0 kg gross weight.');
    }
    if (grossKg < tareKg) {
      throw new BadRequestException(`Gross weight (${grossKg} kg) cannot be less than Tare weight (${tareKg} kg).`);
    }

    const grossMt = Number(new Decimal(grossKg).div(1000).toFixed(3));
    const tareMt = Number(new Decimal(tareKg).div(1000).toFixed(3));
    const netMt = Number(new Decimal(grossMt).minus(tareMt).toFixed(3));

    const ticketNumber = `WB-${new Date().getFullYear()}-${String(this.ticketCounter++).padStart(4, '0')}`;
    const companyId = dto.companyId || '50000000-0000-0000-0000-000000000001';

    const ticket: WeighmentTicketDto = {
      id: crypto.randomUUID ? crypto.randomUUID() : `wb-live-${Date.now()}`,
      companyId,
      ticketNumber,
      tripId: dto.tripId || `LIVE-${gateId}`,
      vehicleNumber: dto.vehicleNumber.trim().toUpperCase(),
      mode: WeighbridgeMode.ON_SITE,
      measurementBasis: MeasurementBasis.ELECTRONIC_WEIGHBRIDGE,
      grossWeightMt: grossMt,
      tareWeightMt: tareMt,
      netWeightMt: netMt,
      weighbridgeOperatorName: user?.fullName || user?.username || 'Live IoT Operator',
      ticketTimestamp: new Date().toISOString(),
      isManualReading: false
    };

    this.tickets.set(ticket.id, ticket);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.username || 'operator',
      action: AuditAction.CREATE,
      entityType: 'IOT_LIVE_WEIGHMENT_SLIP',
      entityId: ticket.id,
      details: {
        ticketNumber,
        gateId,
        vehicleNumber: ticket.vehicleNumber,
        grossKg,
        tareKg,
        netMt,
        rawPacket: live.rawPacket,
        remarks: dto.remarks
      }
    });

    return ticket;
  }
}
