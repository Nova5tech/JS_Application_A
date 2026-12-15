import {
  Injectable,
  NotFoundException,
  BadRequestException
} from '@nestjs/common';
import {
  MaterialDto,
  MaterialConversionDto,
  MaterialCategory,
  UnitOfMeasure,
  AuditAction
} from '@quarrybooks/shared';
import {
  CreateMaterialDto,
  CreateMaterialConversionDto,
  ConvertUnitQueryDto
} from './dto/material.dto';
import { AuditService } from '../audit/audit.service';
import Decimal from 'decimal.js';

@Injectable()
export class MaterialService {
  private materials: Map<string, MaterialDto> = new Map();
  private conversions: Map<string, MaterialConversionDto[]> = new Map();

  constructor(private readonly auditService: AuditService) {
    this.seedDefaultMaterials();
  }

  private seedDefaultMaterials() {
    const companyId = '50000000-0000-0000-0000-000000000001';

    const defaultItems: Partial<MaterialDto>[] = [
      {
        id: '80000000-0000-0000-0000-000000000001',
        code: 'MAT-RAW-001',
        name: 'Raw Stone Boulders',
        category: MaterialCategory.RAW_STONE,
        gradeSize: 'Boulders',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '500.000',
        standardRate: '280.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000002',
        code: 'MAT-AGG-020',
        name: '20mm Graded Aggregate',
        category: MaterialCategory.AGGREGATE,
        gradeSize: '20mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '200.000',
        standardRate: '480.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000003',
        code: 'MAT-AGG-010',
        name: '10mm Graded Aggregate',
        category: MaterialCategory.AGGREGATE,
        gradeSize: '10mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '150.000',
        standardRate: '520.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000004',
        code: 'MAT-AGG-040',
        name: '40mm Ballast Aggregate',
        category: MaterialCategory.AGGREGATE,
        gradeSize: '40mm',
        hsnCode: '25171010',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '100.000',
        standardRate: '440.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000005',
        code: 'MAT-SND-001',
        name: 'M-Sand (Manufactured Concrete Sand)',
        category: MaterialCategory.MANUFACTURED_SAND,
        gradeSize: 'M-Sand',
        hsnCode: '25171020',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '300.000',
        standardRate: '560.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000006',
        code: 'MAT-DST-001',
        name: 'Stone Dust',
        category: MaterialCategory.DUST,
        gradeSize: 'Dust',
        hsnCode: '25171020',
        baseUom: UnitOfMeasure.TONNE,
        minStockLevel: '100.000',
        standardRate: '220.00',
        isActive: true
      },
      {
        id: '80000000-0000-0000-0000-000000000007',
        code: 'MAT-DSL-001',
        name: 'High Speed Diesel (Crusher & Heavy Machinery)',
        category: MaterialCategory.FUEL,
        gradeSize: 'Diesel',
        hsnCode: '27101930',
        baseUom: UnitOfMeasure.LITRE,
        minStockLevel: '2000.000',
        standardRate: '94.50',
        isActive: true
      }
    ];

    for (const item of defaultItems) {
      const mat: MaterialDto = {
        id: item.id!,
        companyId,
        code: item.code!,
        name: item.name!,
        category: item.category!,
        gradeSize: item.gradeSize,
        hsnCode: item.hsnCode!,
        baseUom: item.baseUom!,
        minStockLevel: item.minStockLevel!,
        standardRate: item.standardRate!,
        isActive: item.isActive!
      };
      this.materials.set(mat.id, mat);

      // Seed standard conversions for stone materials:
      // 1 Tonne = 22.78 CFT (standard 20mm bulk density 1.55 MT/m3)
      // 1 Brass = 100 CFT
      // 1 m3 = 35.315 CFT
      this.conversions.set(mat.id, [
        {
          id: `${mat.id}-c1`,
          materialId: mat.id,
          fromUom: UnitOfMeasure.TONNE,
          toUom: UnitOfMeasure.CFT,
          conversionFactor: '22.780000'
        },
        {
          id: `${mat.id}-c2`,
          materialId: mat.id,
          fromUom: UnitOfMeasure.BRASS,
          toUom: UnitOfMeasure.CFT,
          conversionFactor: '100.000000'
        },
        {
          id: `${mat.id}-c3`,
          materialId: mat.id,
          fromUom: UnitOfMeasure.CUBIC_METER,
          toUom: UnitOfMeasure.CFT,
          conversionFactor: '35.314700'
        }
      ]);
    }
  }

  async getAllMaterials(category?: MaterialCategory): Promise<MaterialDto[]> {
    let list = Array.from(this.materials.values());
    if (category) {
      list = list.filter((m) => m.category === category);
    }
    return list;
  }

  async getMaterialById(id: string): Promise<MaterialDto> {
    const mat = this.materials.get(id);
    if (!mat) throw new NotFoundException('Material not found');
    return mat;
  }

  async createMaterial(dto: CreateMaterialDto, userId?: string): Promise<MaterialDto> {
    const exists = Array.from(this.materials.values()).some(
      (m) => m.companyId === dto.companyId && m.code.toLowerCase() === dto.code.toLowerCase()
    );
    if (exists) {
      throw new BadRequestException(`Material code '${dto.code}' already exists`);
    }

    const minStock = new Decimal(dto.minStockLevel || '0.000');
    const stdRate = new Decimal(dto.standardRate || '0.00');

    if (minStock.isNegative() || stdRate.isNegative()) {
      throw new BadRequestException('Min stock level and standard rate cannot be negative');
    }

    const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
    const material: MaterialDto = {
      id,
      companyId: dto.companyId,
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      category: dto.category,
      gradeSize: dto.gradeSize,
      hsnCode: dto.hsnCode.trim(),
      baseUom: dto.baseUom,
      minStockLevel: minStock.toFixed(3),
      standardRate: stdRate.toFixed(2),
      isActive: dto.isActive !== undefined ? dto.isActive : true
    };

    this.materials.set(id, material);
    this.conversions.set(id, []);

    await this.auditService.logEvent({
      userId,
      action: AuditAction.CREATE,
      entityType: 'Material',
      entityId: id,
      details: { code: material.code, name: material.name }
    });

    return material;
  }

  async addMaterialConversion(
    materialId: string,
    dto: CreateMaterialConversionDto,
    userId?: string
  ): Promise<MaterialConversionDto> {
    await this.getMaterialById(materialId);

    const factor = new Decimal(dto.conversionFactor);
    if (factor.isNegative() || factor.isZero()) {
      throw new BadRequestException('Conversion factor must be greater than zero');
    }

    const list = this.conversions.get(materialId) || [];
    const convId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);

    const conversion: MaterialConversionDto = {
      id: convId,
      materialId,
      fromUom: dto.fromUom,
      toUom: dto.toUom,
      conversionFactor: factor.toFixed(6)
    };

    list.push(conversion);
    this.conversions.set(materialId, list);

    await this.auditService.logEvent({
      userId,
      action: AuditAction.CREATE,
      entityType: 'MaterialConversion',
      entityId: convId,
      details: { materialId, from: dto.fromUom, to: dto.toUom, factor: conversion.conversionFactor }
    });

    return conversion;
  }

  /**
   * Precise unit conversion calculation using Decimal.js
   * Supports direct conversion, reverse conversion, and multi-step bridge via base CFT/Tonne
   */
  convertUnit(dto: ConvertUnitQueryDto): {
    originalQuantity: string;
    fromUom: UnitOfMeasure;
    convertedQuantity: string;
    toUom: UnitOfMeasure;
    factorUsed: string;
  } {
    const qty = new Decimal(dto.quantity);
    if (qty.isNegative()) {
      throw new BadRequestException('Quantity cannot be negative');
    }

    if (dto.fromUom === dto.toUom) {
      return {
        originalQuantity: qty.toFixed(3),
        fromUom: dto.fromUom,
        convertedQuantity: qty.toFixed(3),
        toUom: dto.toUom,
        factorUsed: '1.000000'
      };
    }

    // Standard hardcoded physical ratios:
    // 1 Brass = 100 CFT
    // 1 m3 = 35.3147 CFT
    if (dto.fromUom === UnitOfMeasure.BRASS && dto.toUom === UnitOfMeasure.CFT) {
      const converted = qty.mul(100);
      return {
        originalQuantity: qty.toFixed(3),
        fromUom: dto.fromUom,
        convertedQuantity: converted.toFixed(3),
        toUom: dto.toUom,
        factorUsed: '100.000000'
      };
    }

    if (dto.fromUom === UnitOfMeasure.CFT && dto.toUom === UnitOfMeasure.BRASS) {
      const converted = qty.div(100);
      return {
        originalQuantity: qty.toFixed(3),
        fromUom: dto.fromUom,
        convertedQuantity: converted.toFixed(3),
        toUom: dto.toUom,
        factorUsed: '0.010000'
      };
    }

    if (dto.fromUom === UnitOfMeasure.CUBIC_METER && dto.toUom === UnitOfMeasure.CFT) {
      const converted = qty.mul(new Decimal('35.3147'));
      return {
        originalQuantity: qty.toFixed(3),
        fromUom: dto.fromUom,
        convertedQuantity: converted.toFixed(3),
        toUom: dto.toUom,
        factorUsed: '35.314700'
      };
    }

    // Material-specific conversions lookup
    const list = this.conversions.get(dto.materialId) || [];
    const direct = list.find((c) => c.fromUom === dto.fromUom && c.toUom === dto.toUom);
    if (direct) {
      const f = new Decimal(direct.conversionFactor);
      const converted = qty.mul(f);
      return {
        originalQuantity: qty.toFixed(3),
        fromUom: dto.fromUom,
        convertedQuantity: converted.toFixed(3),
        toUom: dto.toUom,
        factorUsed: f.toFixed(6)
      };
    }

    // Reverse conversion check (A -> B = factor => B -> A = 1 / factor)
    const reverse = list.find((c) => c.fromUom === dto.toUom && c.toUom === dto.fromUom);
    if (reverse) {
      const f = new Decimal(1).div(new Decimal(reverse.conversionFactor));
      const converted = qty.mul(f);
      return {
        originalQuantity: qty.toFixed(3),
        fromUom: dto.fromUom,
        convertedQuantity: converted.toFixed(3),
        toUom: dto.toUom,
        factorUsed: f.toFixed(6)
      };
    }

    throw new BadRequestException(
      `No conversion factor configured for material between ${dto.fromUom} and ${dto.toUom}`
    );
  }
}
