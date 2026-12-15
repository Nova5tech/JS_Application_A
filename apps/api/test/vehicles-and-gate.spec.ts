import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { VehiclesService } from '../src/modules/vehicles/vehicles.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { CompanyService } from '../src/modules/company/company.service';
import {
  VehicleCategory,
  VehicleOwnership,
  TripDirection,
  TripPurpose,
  TripStatus
} from '@quarrybooks/shared';

describe('Vehicles and Gate Operations Service', () => {
  let service: VehiclesService;
  const companyId = '50000000-0000-0000-0000-000000000001';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehiclesService,
        {
          provide: AuditService,
          useValue: {
            logEvent: jest.fn().mockResolvedValue(undefined)
          }
        },
        {
          provide: CompanyService,
          useValue: {
            assertDateNotInLockedPeriod: jest.fn()
          }
        }
      ]
    }).compile();

    service = module.get<VehiclesService>(VehiclesService);
  });

  it('should be defined and seed initial vehicles & drivers', async () => {
    expect(service).toBeDefined();
    const vehicles = await service.getVehicles(companyId);
    expect(vehicles.length).toBeGreaterThanOrEqual(3);
    const drivers = await service.getDrivers(companyId);
    expect(drivers.length).toBeGreaterThanOrEqual(2);
  });

  describe('Vehicle Master Management', () => {
    it('should register a new vehicle with uppercase number', async () => {
      const v = await service.createVehicle({
        companyId,
        vehicleNumber: 'ap39vb9999',
        category: VehicleCategory.TIPPER,
        ownership: VehicleOwnership.CUSTOMER_VEHICLE,
        ownerPartyName: 'Srinivasa Infra',
        grossVehicleWeightCapacityMt: 38.0,
        defaultTareWeightMt: 12.0
      });

      expect(v.id).toBeDefined();
      expect(v.vehicleNumber).toBe('AP39VB9999');
      expect(v.grossVehicleWeightCapacityMt).toBe(38.0);
    });

    it('should reject duplicate registration number for active vehicle', async () => {
      await expect(
        service.createVehicle({
          companyId,
          vehicleNumber: 'AP05TG1234', // seeded vehicle
          category: VehicleCategory.TIPPER,
          ownership: VehicleOwnership.OWN_FLEET,
          grossVehicleWeightCapacityMt: 35.0
        })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Gate Operations & Trip State Machine', () => {
    it('should successfully log gate entry for an inward vehicle', async () => {
      const trip = await service.createGateEntry({
        companyId,
        vehicleNumber: 'AP05TG1234',
        driverName: 'Ramu Naidu',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD,
        materialName: 'Raw Stone Boulders'
      });

      expect(trip.id).toBeDefined();
      expect(trip.tripNumber).toMatch(/^TRIP-2026-\d{4}$/);
      expect(trip.status).toBe(TripStatus.GATE_ENTERED);
      expect(trip.vehicleNumber).toBe('AP05TG1234');
    });

    it('should PREVENT duplicate active gate entry for the same vehicle while inside quarry', async () => {
      // First entry
      await service.createGateEntry({
        companyId,
        vehicleNumber: 'AP05UB5678',
        driverName: 'K. Subba Rao',
        direction: TripDirection.OUTWARD,
        purpose: TripPurpose.FINISHED_GOODS_DISPATCH,
        materialName: '20mm Graded Aggregate'
      });

      // Second attempt while first is not exited
      await expect(
        service.createGateEntry({
          companyId,
          vehicleNumber: 'AP05UB5678',
          driverName: 'K. Subba Rao',
          direction: TripDirection.OUTWARD,
          purpose: TripPurpose.FINISHED_GOODS_DISPATCH
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should PROHIBIT gate exit if trip lacks verified weighment or approved quantity', async () => {
      const trip = await service.createGateEntry({
        companyId,
        vehicleNumber: 'AP04TX9012',
        driverName: 'Suresh Kumar',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD
      });

      // Attempt exit without weighment
      await expect(
        service.completeGateExit({
          tripId: trip.id
        })
      ).rejects.toThrow('Gate exit prohibited: Trip has no verified weighment ticket or approved material quantity.');
    });

    it('should permit gate exit after weighment update and compute turnaround minutes', async () => {
      const trip = await service.createGateEntry({
        companyId,
        vehicleNumber: 'AP07BB1122',
        driverName: 'Venkat Rao',
        direction: TripDirection.OUTWARD,
        purpose: TripPurpose.FINISHED_GOODS_DISPATCH,
        materialName: '20mm Graded Aggregate'
      });

      // Simulate weighment completion
      await service.updateTripWeighment(trip.id, {
        grossWeightMt: 34.5,
        tareWeightMt: 12.0,
        netWeightMt: 22.5,
        weighmentTicketId: 'wt-test-1',
        status: TripStatus.QUANTITY_VERIFIED
      });

      // Now complete gate exit
      const exited = await service.completeGateExit({
        tripId: trip.id
      });

      expect(exited.status).toBe(TripStatus.GATE_EXITED);
      expect(exited.gatePassNumber).toMatch(/^GP-2026-\d{4}$/);
      expect(exited.turnaroundMinutes).toBeGreaterThanOrEqual(0);
      expect(exited.netWeightMt).toBe(22.5);

      // Now that vehicle has exited, it can legitimately enter again
      const reEntry = await service.createGateEntry({
        companyId,
        vehicleNumber: 'AP07BB1122',
        driverName: 'Venkat Rao',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD
      });
      expect(reEntry.id).toBeDefined();
    });

    it('should allow supervisor to cancel an unexited trip with reason', async () => {
      const trip = await service.createGateEntry({
        companyId,
        vehicleNumber: 'AP09ZZ0001',
        driverName: 'Driver X',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD
      });

      const cancelled = await service.cancelTrip(trip.id, 'Wrong vehicle entered by mistake');
      expect(cancelled.status).toBe(TripStatus.CANCELLED);
      expect(cancelled.notes).toContain('Wrong vehicle entered by mistake');
    });
  });

  describe('Dashboard and Operational Reports', () => {
    it('should calculate live dashboard operational metrics', async () => {
      const metrics = await service.getDashboardMetrics(companyId);
      expect(metrics.totalVehicles).toBeGreaterThanOrEqual(3);
      expect(typeof metrics.vehiclesInside).toBe('number');
      expect(typeof metrics.averageTurnaroundMinutes).toBe('number');
    });

    it('should return daily register and turnaround reports', async () => {
      const daily = await service.getDailyRegisterReport(companyId);
      expect(daily.companyId).toBe(companyId);
      expect(Array.isArray(daily.trips)).toBe(true);

      const turnaround = await service.getTurnaroundReport(companyId, 60);
      expect(turnaround.thresholdMinutes).toBe(60);
      expect(Array.isArray(turnaround.exceedingTrips)).toBe(true);
    });
  });
});
