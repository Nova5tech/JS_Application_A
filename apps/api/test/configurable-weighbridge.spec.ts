import { Test, TestingModule } from '@nestjs/testing';
import { WeighbridgeService } from '../src/modules/weighbridge/weighbridge.service';
import { VehiclesService } from '../src/modules/vehicles/vehicles.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { CompanyService } from '../src/modules/company/company.service';
import {
  WeighbridgeMode,
  MeasurementBasis,
  TripDirection,
  TripPurpose,
  TripStatus
} from '@quarrybooks/shared';

describe('Configurable Weighbridge Service', () => {
  let weighbridgeService: WeighbridgeService;
  let vehiclesService: VehiclesService;
  const companyId = '50000000-0000-0000-0000-000000000001';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WeighbridgeService,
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

    weighbridgeService = module.get<WeighbridgeService>(WeighbridgeService);
    vehiclesService = module.get<VehiclesService>(VehiclesService);
  });

  it('should be defined with default Mode A (On-Site)', async () => {
    expect(weighbridgeService).toBeDefined();
    const settings = await weighbridgeService.getSettings(companyId);
    expect(settings.activeWeighbridgeMode).toBe(WeighbridgeMode.ON_SITE);
  });

  describe('Mode A: On-Site Weighbridge Engine', () => {
    it('should calculate exact net weight (Gross - Tare) with fixed-point decimal arithmetic', async () => {
      const trip = await vehiclesService.createGateEntry({
        companyId,
        vehicleNumber: 'AP05TG1234',
        driverName: 'Ramu Naidu',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD
      });

      const ticket = await weighbridgeService.recordOnSiteWeighment({
        companyId,
        tripId: trip.id,
        vehicleNumber: 'AP05TG1234',
        grossWeightMt: 35.85,
        tareWeightMt: 12.30
      });

      expect(ticket.id).toBeDefined();
      expect(ticket.ticketNumber).toMatch(/^WT-2026-\d{4}$/);
      expect(ticket.netWeightMt).toBe(23.55);
      expect(ticket.mode).toBe(WeighbridgeMode.ON_SITE);
      expect(ticket.measurementBasis).toBe(MeasurementBasis.ELECTRONIC_WEIGHBRIDGE);

      // Verify trip was updated
      const updatedTrip = await vehiclesService.getGateTripById(trip.id);
      expect(updatedTrip.netWeightMt).toBe(23.55);
      expect(updatedTrip.status).toBe(TripStatus.QUANTITY_VERIFIED);
    });

    it('should reject weighment when Gross weight is less than Tare weight', async () => {
      const trip = await vehiclesService.createGateEntry({
        companyId,
        vehicleNumber: 'AP05UB5678',
        driverName: 'Driver Y',
        direction: TripDirection.OUTWARD,
        purpose: TripPurpose.FINISHED_GOODS_DISPATCH
      });

      await expect(
        weighbridgeService.recordOnSiteWeighment({
          companyId,
          tripId: trip.id,
          vehicleNumber: 'AP05UB5678',
          grossWeightMt: 10.0,
          tareWeightMt: 14.5
        })
      ).rejects.toThrow('Gross weight (10 MT) cannot be less than Tare weight (14.5 MT).');
    });
  });

  describe('Mode B: External Weighbridge Slip Validation', () => {
    it('should validate and record third-party weighbridge slip without fabricating electronic readings', async () => {
      const trip = await vehiclesService.createGateEntry({
        companyId,
        vehicleNumber: 'AP04TX9012',
        driverName: 'Suresh Kumar',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD
      });

      const ticket = await weighbridgeService.recordExternalSlip({
        companyId,
        tripId: trip.id,
        vehicleNumber: 'AP04TX9012',
        externalWeighbridgeName: 'Kovvur Dharani Weighbridge',
        externalSlipNumber: 'KDW-98721',
        externalSlipDate: '2026-11-19',
        grossWeightMt: 41.20,
        tareWeightMt: 13.50
      });

      expect(ticket.id).toBeDefined();
      expect(ticket.ticketNumber).toMatch(/^EXT-2026-\d{4}$/);
      expect(ticket.netWeightMt).toBe(27.70);
      expect(ticket.mode).toBe(WeighbridgeMode.EXTERNAL);
      expect(ticket.measurementBasis).toBe(MeasurementBasis.EXTERNAL_SLIP);
      expect(ticket.externalWeighbridgeName).toBe('Kovvur Dharani Weighbridge');
      expect(ticket.externalSlipNumber).toBe('KDW-98721');

      // Verify trip reflects external mode
      const updatedTrip = await vehiclesService.getGateTripById(trip.id);
      expect(updatedTrip.measurementMode).toBe(WeighbridgeMode.EXTERNAL);
      expect(updatedTrip.netWeightMt).toBe(27.70);
    });
  });

  describe('Mode C: Manual Quantity Entry & Unit Conversions', () => {
    it('should convert volumetric Brass into Metric Tonnes accurately (1 Brass = 4.00 MT)', async () => {
      const trip = await vehiclesService.createGateEntry({
        companyId,
        vehicleNumber: 'AP09CC3344',
        driverName: 'Driver Z',
        direction: TripDirection.INWARD,
        purpose: TripPurpose.RAW_MATERIAL_INWARD
      });

      const ticket = await weighbridgeService.recordManualQuantity({
        companyId,
        tripId: trip.id,
        vehicleNumber: 'AP09CC3344',
        manualQuantity: 5.5, // 5.5 Brass = 22.0 MT
        manualUom: 'BRASS',
        measurementBasis: MeasurementBasis.MANUAL_VOLUMETRIC_BRASS,
        manualApprovedBy: 'M. Jagadeesh (Quarry Incharge)',
        manualReason: 'Pit-level excavation direct delivery without weighbridge'
      });

      expect(ticket.mode).toBe(WeighbridgeMode.MANUAL);
      expect(ticket.measurementBasis).toBe(MeasurementBasis.MANUAL_VOLUMETRIC_BRASS);
      expect(ticket.netWeightMt).toBe(22.0); // 5.5 * 4.00
      expect(ticket.manualQuantity).toBe(5.5);
      expect(ticket.manualUom).toBe('BRASS');

      const updatedTrip = await vehiclesService.getGateTripById(trip.id);
      expect(updatedTrip.measurementMode).toBe(WeighbridgeMode.MANUAL);
      expect(updatedTrip.netWeightMt).toBe(22.0);
    });

    it('should convert volumetric CFT into Metric Tonnes accurately (100 CFT = 4.00 MT)', async () => {
      const trip = await vehiclesService.createGateEntry({
        companyId,
        vehicleNumber: 'AP09CC3345',
        driverName: 'Driver W',
        direction: TripDirection.OUTWARD,
        purpose: TripPurpose.FINISHED_GOODS_DISPATCH
      });

      const ticket = await weighbridgeService.recordManualQuantity({
        companyId,
        tripId: trip.id,
        vehicleNumber: 'AP09CC3345',
        manualQuantity: 300, // 300 CFT = 12.0 MT
        manualUom: 'CFT',
        measurementBasis: MeasurementBasis.MANUAL_VOLUMETRIC_CFT,
        manualApprovedBy: 'M. Jagadeesh',
        manualReason: 'Customer small tractor delivery'
      });

      expect(ticket.netWeightMt).toBe(12.0);
      expect(ticket.measurementBasis).toBe(MeasurementBasis.MANUAL_VOLUMETRIC_CFT);
    });
  });

  describe('Configuration Integrity and Mode Switching', () => {
    it('should allow administrator to update operational weighbridge mode', async () => {
      const updated = await weighbridgeService.updateSettings({
        companyId,
        activeWeighbridgeMode: WeighbridgeMode.EXTERNAL,
        tareTolerancePercent: 2.5,
        turnaroundThresholdMinutes: 45
      });

      expect(updated.activeWeighbridgeMode).toBe(WeighbridgeMode.EXTERNAL);
      expect(updated.tareTolerancePercent).toBe(2.5);
      expect(updated.turnaroundThresholdMinutes).toBe(45);

      const fetched = await weighbridgeService.getSettings(companyId);
      expect(fetched.activeWeighbridgeMode).toBe(WeighbridgeMode.EXTERNAL);
    });
  });
});
