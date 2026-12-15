import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  VehicleDto,
  DriverDto,
  GateTripDto,
  TripStatus,
  TripDirection,
  WeighbridgeMode,
  VehicleCategory,
  VehicleOwnership,
  AuditAction
} from '@quarrybooks/shared';
import { CreateVehicleDto, UpdateVehicleDto, CreateDriverDto, UpdateDriverDto, CreateGateEntryDto, CompleteGateExitDto } from './dto/vehicle.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class VehiclesService {
  private vehicles: Map<string, VehicleDto> = new Map();
  private drivers: Map<string, DriverDto> = new Map();
  private trips: Map<string, GateTripDto> = new Map();
  private tripCounter = 1;
  private gatePassCounter = 1;

  constructor(
    private readonly auditService: AuditService
  ) {
    this.seedInitialData();
  }

  private seedInitialData() {
    const companyId = '50000000-0000-0000-0000-000000000001';

    // Seed Vehicles
    const sampleVehicles: VehicleDto[] = [
      {
        id: 'v-001',
        companyId,
        vehicleNumber: 'AP05TG1234',
        category: VehicleCategory.TIPPER,
        ownership: VehicleOwnership.OWN_FLEET,
        transporterName: 'Jetty Logistics',
        grossVehicleWeightCapacityMt: 35.0,
        defaultTareWeightMt: 12.5,
        isActive: true,
        notes: 'Primary 10-wheeler quarry tipper',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'v-002',
        companyId,
        vehicleNumber: 'AP05UB5678',
        category: VehicleCategory.MULTI_AXLE_TRUCK,
        ownership: VehicleOwnership.CUSTOMER_VEHICLE,
        ownerPartyName: 'Sri Srinivasa Constructions',
        grossVehicleWeightCapacityMt: 42.0,
        defaultTareWeightMt: 14.8,
        isActive: true,
        notes: 'Regular aggregate buyer vehicle',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'v-003',
        companyId,
        vehicleNumber: 'AP04TX9012',
        category: VehicleCategory.DUMPER,
        ownership: VehicleOwnership.SUPPLIER_VEHICLE,
        ownerPartyName: 'Bhavani Mineral Suppliers',
        grossVehicleWeightCapacityMt: 40.0,
        defaultTareWeightMt: 13.2,
        isActive: true,
        notes: 'Boulder delivery dumper',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    for (const v of sampleVehicles) {
      this.vehicles.set(v.id, v);
    }

    // Seed Drivers
    const sampleDrivers: DriverDto[] = [
      {
        id: 'd-001',
        companyId,
        name: 'Ramu Naidu',
        phone: '+91 98481 11222',
        licenceNumber: 'AP052018001234',
        assignedVehicleId: 'v-001',
        assignedVehicleNumber: 'AP05TG1234',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'd-002',
        companyId,
        name: 'K. Subba Rao',
        phone: '+91 94402 33445',
        licenceNumber: 'AP052019005678',
        assignedVehicleId: 'v-002',
        assignedVehicleNumber: 'AP05UB5678',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    for (const d of sampleDrivers) {
      this.drivers.set(d.id, d);
    }
  }

  // --- VEHICLE MASTER ---

  async createVehicle(dto: CreateVehicleDto, user?: any): Promise<VehicleDto> {
    const formattedNum = dto.vehicleNumber.trim().toUpperCase();

    // Check duplicate
    for (const v of this.vehicles.values()) {
      if (v.companyId === dto.companyId && v.vehicleNumber.toUpperCase() === formattedNum) {
        throw new BadRequestException(`Vehicle registration number ${formattedNum} is already registered.`);
      }
    }

    const vehicle: VehicleDto = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      vehicleNumber: formattedNum,
      category: dto.category,
      ownership: dto.ownership,
      ownerPartyId: dto.ownerPartyId,
      ownerPartyName: dto.ownerPartyName,
      transporterName: dto.transporterName,
      grossVehicleWeightCapacityMt: dto.grossVehicleWeightCapacityMt,
      defaultTareWeightMt: dto.defaultTareWeightMt,
      isActive: true,
      notes: dto.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.vehicles.set(vehicle.id, vehicle);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Supervisor',
      action: AuditAction.CREATE,
      entityType: 'VEHICLE',
      entityId: vehicle.id,
      details: { vehicleNumber: vehicle.vehicleNumber, category: vehicle.category }
    });

    return vehicle;
  }

  async getVehicles(companyId: string, search?: string): Promise<VehicleDto[]> {
    let list = Array.from(this.vehicles.values()).filter(v => v.companyId === companyId);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(v =>
        v.vehicleNumber.toLowerCase().includes(q) ||
        (v.transporterName && v.transporterName.toLowerCase().includes(q)) ||
        (v.ownerPartyName && v.ownerPartyName.toLowerCase().includes(q))
      );
    }
    return list;
  }

  async getVehicleById(id: string): Promise<VehicleDto> {
    const v = this.vehicles.get(id);
    if (!v) throw new NotFoundException('Vehicle not found');
    return v;
  }

  async updateVehicle(id: string, dto: UpdateVehicleDto, user?: any): Promise<VehicleDto> {
    const v = await this.getVehicleById(id);
    const updated: VehicleDto = {
      ...v,
      ...dto,
      updatedAt: new Date().toISOString()
    };
    this.vehicles.set(id, updated);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Supervisor',
      action: AuditAction.UPDATE,
      entityType: 'VEHICLE',
      entityId: id,
      details: { updatedFields: Object.keys(dto) }
    });

    return updated;
  }

  // --- DRIVER MASTER ---

  async createDriver(dto: CreateDriverDto, user?: any): Promise<DriverDto> {
    const driver: DriverDto = {
      id: crypto.randomUUID(),
      companyId: dto.companyId,
      name: dto.name.trim(),
      phone: dto.phone.trim(),
      licenceNumber: dto.licenceNumber?.trim(),
      assignedVehicleId: dto.assignedVehicleId,
      assignedVehicleNumber: dto.assignedVehicleNumber,
      isActive: true,
      notes: dto.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.drivers.set(driver.id, driver);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Supervisor',
      action: AuditAction.CREATE,
      entityType: 'DRIVER',
      entityId: driver.id,
      details: { driverName: driver.name, phone: driver.phone }
    });

    return driver;
  }

  async getDrivers(companyId: string, search?: string): Promise<DriverDto[]> {
    let list = Array.from(this.drivers.values()).filter(d => d.companyId === companyId);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        d.name.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        (d.assignedVehicleNumber && d.assignedVehicleNumber.toLowerCase().includes(q))
      );
    }
    return list;
  }

  async getDriverById(id: string): Promise<DriverDto> {
    const d = this.drivers.get(id);
    if (!d) throw new NotFoundException('Driver not found');
    return d;
  }

  async updateDriver(id: string, dto: UpdateDriverDto, user?: any): Promise<DriverDto> {
    const d = await this.getDriverById(id);
    const updated: DriverDto = {
      ...d,
      ...dto,
      updatedAt: new Date().toISOString()
    };
    this.drivers.set(id, updated);
    if (user) {
      await this.auditService.logEvent({
        userId: user.id,
        username: user.name || 'Gate Supervisor',
        action: AuditAction.UPDATE,
        entityType: 'DRIVER',
        entityId: id,
        details: { updatedFields: Object.keys(dto) }
      });
    }
    return updated;
  }

  // --- GATE OPERATIONS & TRIPS ---

  async createGateEntry(dto: CreateGateEntryDto, user?: any): Promise<GateTripDto> {
    const vehicleNum = dto.vehicleNumber.trim().toUpperCase();

    // Check duplicate active trip inside the quarry
    for (const t of this.trips.values()) {
      if (
        t.companyId === dto.companyId &&
        t.vehicleNumber.toUpperCase() === vehicleNum &&
        t.status !== TripStatus.GATE_EXITED &&
        t.status !== TripStatus.CANCELLED
      ) {
        throw new BadRequestException(
          `Vehicle ${vehicleNum} already has an active gate entry (#${t.tripNumber}) in status '${t.status}'. Vehicle must complete gate exit before a new entry can be registered.`
        );
      }
    }

    const tripSeq = String(this.tripCounter++).padStart(4, '0');
    const tripNumber = `TRIP-${new Date().getFullYear()}-${tripSeq}`;

    // Get active weighbridge mode from settings (default ON_SITE)
    const mode = WeighbridgeMode.ON_SITE;

    const trip: GateTripDto = {
      id: crypto.randomUUID(),
      tripNumber,
      companyId: dto.companyId,
      vehicleId: dto.vehicleId,
      vehicleNumber: vehicleNum,
      driverId: dto.driverId,
      driverName: dto.driverName,
      driverPhone: dto.driverPhone,
      transporterName: dto.transporterName,
      direction: dto.direction,
      purpose: dto.purpose,
      materialId: dto.materialId,
      materialName: dto.materialName,
      partyId: dto.partyId,
      partyName: dto.partyName,
      referenceDocNumber: dto.referenceDocNumber,
      entryTimestamp: new Date().toISOString(),
      status: TripStatus.GATE_ENTERED,
      measurementMode: mode,
      entryOperatorName: user?.name || 'Gate Operator',
      notes: dto.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.trips.set(trip.id, trip);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Operator',
      action: AuditAction.CREATE,
      entityType: 'GATE_ENTRY',
      entityId: trip.id,
      details: { tripNumber, vehicleNumber: vehicleNum, direction: dto.direction, purpose: dto.purpose }
    });

    return trip;
  }

  async getGateTrips(
    companyId: string,
    filters?: { status?: string; direction?: string; vehicleNumber?: string; date?: string }
  ): Promise<GateTripDto[]> {
    let list = Array.from(this.trips.values()).filter(t => t.companyId === companyId);

    if (filters?.status) {
      list = list.filter(t => t.status === filters.status);
    }
    if (filters?.direction) {
      list = list.filter(t => t.direction === filters.direction);
    }
    if (filters?.vehicleNumber) {
      const q = filters.vehicleNumber.toLowerCase();
      list = list.filter(t => t.vehicleNumber.toLowerCase().includes(q));
    }
    if (filters?.date) {
      list = list.filter(t => t.entryTimestamp.startsWith(filters.date!));
    }

    // Sort descending by entry time
    return list.sort((a, b) => new Date(b.entryTimestamp).getTime() - new Date(a.entryTimestamp).getTime());
  }

  async getGateTripById(id: string): Promise<GateTripDto> {
    const t = this.trips.get(id);
    if (!t) throw new NotFoundException('Gate trip record not found');
    return t;
  }

  async updateTripWeighment(
    tripId: string,
    update: {
      grossWeightMt?: number;
      tareWeightMt?: number;
      netWeightMt: number;
      weighmentTicketId?: string;
      measurementMode?: WeighbridgeMode;
      status?: TripStatus;
    }
  ): Promise<GateTripDto> {
    const trip = await this.getGateTripById(tripId);
    if (trip.status === TripStatus.GATE_EXITED || trip.status === TripStatus.CANCELLED) {
      throw new BadRequestException(`Cannot update weighment on closed trip in status ${trip.status}.`);
    }

    trip.grossWeightMt = update.grossWeightMt ?? trip.grossWeightMt;
    trip.tareWeightMt = update.tareWeightMt ?? trip.tareWeightMt;
    trip.netWeightMt = update.netWeightMt;
    trip.weighmentTicketId = update.weighmentTicketId ?? trip.weighmentTicketId;
    if (update.measurementMode) trip.measurementMode = update.measurementMode;
    trip.status = update.status || TripStatus.QUANTITY_VERIFIED;
    trip.updatedAt = new Date().toISOString();

    this.trips.set(tripId, trip);
    return trip;
  }

  async completeGateExit(dto: CompleteGateExitDto, user?: any): Promise<GateTripDto> {
    const trip = await this.getGateTripById(dto.tripId);

    if (trip.status === TripStatus.GATE_EXITED) {
      throw new BadRequestException('Vehicle has already completed gate exit.');
    }
    if (trip.status === TripStatus.CANCELLED) {
      throw new BadRequestException('Cannot exit a cancelled trip.');
    }

    // Verification check: Must have verified weight or declared manual quantity
    const finalQty = dto.verifiedQuantityMt ?? trip.netWeightMt;
    if (finalQty === undefined || finalQty === null || finalQty < 0) {
      throw new BadRequestException(
        'Gate exit prohibited: Trip has no verified weighment ticket or approved material quantity.'
      );
    }

    const gatePassSeq = String(this.gatePassCounter++).padStart(4, '0');
    const gatePassNumber = dto.gatePassNumber || `GP-${new Date().getFullYear()}-${gatePassSeq}`;

    const now = new Date();
    const entryTime = new Date(trip.entryTimestamp);
    const turnaroundMinutes = Math.max(1, Math.round((now.getTime() - entryTime.getTime()) / 60000));

    trip.status = TripStatus.GATE_EXITED;
    trip.gatePassNumber = gatePassNumber;
    trip.exitTimestamp = now.toISOString();
    trip.turnaroundMinutes = turnaroundMinutes;
    trip.exitOperatorName = user?.name || 'Gate Operator';
    trip.netWeightMt = finalQty;
    trip.updatedAt = now.toISOString();

    this.trips.set(trip.id, trip);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Operator',
      action: AuditAction.UPDATE,
      entityType: 'GATE_EXIT',
      entityId: trip.id,
      details: {
        tripNumber: trip.tripNumber,
        gatePassNumber,
        turnaroundMinutes,
        verifiedQuantityMt: finalQty
      }
    });

    return trip;
  }

  async cancelTrip(id: string, reason: string, user?: any): Promise<GateTripDto> {
    const trip = await this.getGateTripById(id);
    if (trip.status === TripStatus.GATE_EXITED) {
      throw new BadRequestException('Cannot cancel a trip that has already exited the quarry.');
    }

    trip.status = TripStatus.CANCELLED;
    trip.notes = trip.notes ? `${trip.notes} | Cancelled: ${reason}` : `Cancelled: ${reason}`;
    trip.updatedAt = new Date().toISOString();

    this.trips.set(id, trip);

    await this.auditService.logEvent({
      userId: user?.id,
      username: user?.name || 'Gate Supervisor',
      action: AuditAction.DELETE,
      entityType: 'GATE_TRIP_CANCEL',
      entityId: trip.id,
      details: { tripNumber: trip.tripNumber, reason }
    });

    return trip;
  }

  async getDashboardMetrics(companyId: string) {
    const trips = Array.from(this.trips.values()).filter(t => t.companyId === companyId);
    const today = new Date().toISOString().split('T')[0];
    const todayTrips = trips.filter(t => t.entryTimestamp.startsWith(today));

    const insideQuarry = trips.filter(
      t => t.status !== TripStatus.GATE_EXITED && t.status !== TripStatus.CANCELLED
    ).length;

    const todayInward = todayTrips.filter(t => t.direction === TripDirection.INWARD).length;
    const todayOutward = todayTrips.filter(t => t.direction === TripDirection.OUTWARD).length;
    const pendingWeighments = trips.filter(
      t => t.status === TripStatus.GATE_ENTERED || t.status === TripStatus.FIRST_WEIGHMENT
    ).length;
    const completedTrips = todayTrips.filter(t => t.status === TripStatus.GATE_EXITED).length;

    const completedTurnarounds = todayTrips
      .filter(t => t.status === TripStatus.GATE_EXITED && t.turnaroundMinutes !== undefined)
      .map(t => t.turnaroundMinutes!);

    const avgTurnaround =
      completedTurnarounds.length > 0
        ? Math.round(completedTurnarounds.reduce((a, b) => a + b, 0) / completedTurnarounds.length)
        : 0;

    let inwardMt = 0;
    let outwardMt = 0;
    for (const t of todayTrips) {
      if (t.netWeightMt) {
        if (t.direction === TripDirection.INWARD) inwardMt += t.netWeightMt;
        if (t.direction === TripDirection.OUTWARD) outwardMt += t.netWeightMt;
      }
    }

    return {
      totalVehicles: this.vehicles.size,
      vehiclesInside: insideQuarry,
      todayInwardTrips: todayInward,
      todayOutwardTrips: todayOutward,
      pendingWeighments,
      completedTrips,
      averageTurnaroundMinutes: avgTurnaround,
      todayInwardMt: Number(inwardMt.toFixed(2)),
      todayOutwardMt: Number(outwardMt.toFixed(2))
    };
  }

  // --- REPORTING ---

  async getDailyRegisterReport(companyId: string, fromDate?: string, toDate?: string) {
    let trips = Array.from(this.trips.values()).filter(t => t.companyId === companyId);
    if (fromDate) trips = trips.filter(t => t.entryTimestamp >= fromDate);
    if (toDate) trips = trips.filter(t => t.entryTimestamp <= toDate + 'T23:59:59.999Z');

    const inward = trips.filter(t => t.direction === TripDirection.INWARD);
    const outward = trips.filter(t => t.direction === TripDirection.OUTWARD);

    const totalInwardMt = inward.reduce((sum, t) => sum + (t.netWeightMt || 0), 0);
    const totalOutwardMt = outward.reduce((sum, t) => sum + (t.netWeightMt || 0), 0);

    return {
      companyId,
      fromDate: fromDate || 'All',
      toDate: toDate || 'All',
      totalTrips: trips.length,
      inwardTripsCount: inward.length,
      outwardTripsCount: outward.length,
      totalInwardMt: Number(totalInwardMt.toFixed(2)),
      totalOutwardMt: Number(totalOutwardMt.toFixed(2)),
      trips: trips.sort((a, b) => new Date(b.entryTimestamp).getTime() - new Date(a.entryTimestamp).getTime())
    };
  }

  async getTurnaroundReport(companyId: string, thresholdMinutes: number = 60) {
    const trips = Array.from(this.trips.values()).filter(
      t => t.companyId === companyId && t.status === TripStatus.GATE_EXITED && t.turnaroundMinutes !== undefined
    );

    const exceeding = trips.filter(t => t.turnaroundMinutes! > thresholdMinutes);
    const avg =
      trips.length > 0 ? Math.round(trips.reduce((sum, t) => sum + t.turnaroundMinutes!, 0) / trips.length) : 0;

    return {
      companyId,
      thresholdMinutes,
      completedTripsAnalyzed: trips.length,
      averageTurnaroundMinutes: avg,
      tripsExceedingThresholdCount: exceeding.length,
      exceedingTrips: exceeding.sort((a, b) => b.turnaroundMinutes! - a.turnaroundMinutes!)
    };
  }

  async getDiscrepancyReport(companyId: string) {
    const trips = Array.from(this.trips.values()).filter(t => t.companyId === companyId);
    const discrepancies = trips.filter(t => {
      return (
        t.status === TripStatus.CANCELLED ||
        (t.grossWeightMt && t.tareWeightMt && t.grossWeightMt <= t.tareWeightMt)
      );
    });

    return {
      companyId,
      discrepancyCount: discrepancies.length,
      items: discrepancies
    };
  }
}
