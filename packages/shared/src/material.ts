import { MaterialCategory, UnitOfMeasure } from './inventory';

export interface MaterialDto {
  id: string;
  companyId: string;
  code: string;
  name: string;
  category: MaterialCategory;
  gradeSize?: string;
  hsnCode: string;
  baseUom: UnitOfMeasure;
  minStockLevel: string; // Decimal string e.g. "100.000"
  standardRate: string; // Decimal string e.g. "450.00"
  isActive: boolean;
}

export interface MaterialConversionDto {
  id: string;
  materialId: string;
  fromUom: UnitOfMeasure;
  toUom: UnitOfMeasure;
  conversionFactor: string; // Decimal string multiplier
}

export const STONE_GRADES = [
  'Boulders (Raw Stone)',
  '40mm Aggregate',
  '20mm Aggregate',
  '12mm Aggregate',
  '10mm Aggregate',
  '6mm Aggregate (Chips)',
  'GSB (Granular Sub-Base)',
  'WMM (Wet Mix Macadam)',
  'M-Sand (Zone II Crushed Sand)',
  'P-Sand (Plastering Sand)',
  'Stone Dust',
  'Diesel',
  'Crusher Spares & Consumables'
];
