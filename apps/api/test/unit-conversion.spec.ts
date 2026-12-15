import { MaterialService } from '../src/modules/masters/material.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { UnitOfMeasure } from '@quarrybooks/shared';

describe('Material & Unit Conversion Engine (REQ-A11, NFR-04 Verification)', () => {
  let materialService: MaterialService;
  let auditService: AuditService;

  beforeEach(() => {
    auditService = {
      logEvent: jest.fn().mockResolvedValue({ id: 'mock-audit-id' })
    } as unknown as AuditService;

    materialService = new MaterialService(auditService);
  });

  describe('Standard Physical Stone Crushing UOM Ratios', () => {
    it('should accurately convert Brass to CFT (1 Brass = 100 CFT)', () => {
      const result = materialService.convertUnit({
        materialId: '80000000-0000-0000-0000-000000000002',
        quantity: '3.500',
        fromUom: UnitOfMeasure.BRASS,
        toUom: UnitOfMeasure.CFT
      });

      expect(result.convertedQuantity).toBe('350.000');
      expect(result.factorUsed).toBe('100.000000');
    });

    it('should accurately convert CFT to Brass (100 CFT = 1 Brass)', () => {
      const result = materialService.convertUnit({
        materialId: '80000000-0000-0000-0000-000000000002',
        quantity: '475.000',
        fromUom: UnitOfMeasure.CFT,
        toUom: UnitOfMeasure.BRASS
      });

      expect(result.convertedQuantity).toBe('4.750');
      expect(result.factorUsed).toBe('0.010000');
    });

    it('should accurately convert Cubic Meter (m3) to CFT (1 m3 = 35.3147 CFT)', () => {
      const result = materialService.convertUnit({
        materialId: '80000000-0000-0000-0000-000000000002',
        quantity: '10.000',
        fromUom: UnitOfMeasure.CUBIC_METER,
        toUom: UnitOfMeasure.CFT
      });

      expect(result.convertedQuantity).toBe('353.147');
    });

    it('should accurately convert Metric Tonne to CFT using stone bulk density factor', () => {
      // 20mm aggregate has factor 22.78 CFT / Tonne
      const result = materialService.convertUnit({
        materialId: '80000000-0000-0000-0000-000000000002',
        quantity: '25.000',
        fromUom: UnitOfMeasure.TONNE,
        toUom: UnitOfMeasure.CFT
      });

      expect(result.convertedQuantity).toBe('569.500'); // 25 * 22.78 = 569.5
    });

    it('should return identical quantity when converting between same UOMs', () => {
      const result = materialService.convertUnit({
        materialId: '80000000-0000-0000-0000-000000000002',
        quantity: '18.425',
        fromUom: UnitOfMeasure.TONNE,
        toUom: UnitOfMeasure.TONNE
      });

      expect(result.convertedQuantity).toBe('18.425');
      expect(result.factorUsed).toBe('1.000000');
    });

    it('should reject negative quantities with BadRequestException', () => {
      expect(() =>
        materialService.convertUnit({
          materialId: '80000000-0000-0000-0000-000000000002',
          quantity: '-5.000',
          fromUom: UnitOfMeasure.TONNE,
          toUom: UnitOfMeasure.CFT
        })
      ).toThrow(/Quantity cannot be negative/);
    });
  });
});
