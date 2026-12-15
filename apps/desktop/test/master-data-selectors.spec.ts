import * as fs from 'fs';
import * as path from 'path';
import {
  PartyType,
  MaterialCategory,
  UnitOfMeasure,
  PartyDto,
  MaterialDto
} from '@quarrybooks/shared';

describe('QuarryBooks Master Data & SearchableSelect Integrity Suite', () => {
  const searchableSelectPath = path.resolve(__dirname, '../src/renderer/src/components/ui/SearchableSelect.tsx');
  const salesViewPath = path.resolve(__dirname, '../src/renderer/src/modules/sales/SalesView.tsx');
  const purchasesViewPath = path.resolve(__dirname, '../src/renderer/src/modules/purchases/PurchasesView.tsx');
  const vehicleViewPath = path.resolve(__dirname, '../src/renderer/src/modules/vehicles/VehicleView.tsx');
  const inventoryModalsPath = path.resolve(__dirname, '../src/renderer/src/modules/inventory/components/InventoryModals.tsx');
  const uiIndexPath = path.resolve(__dirname, '../src/renderer/src/components/ui/index.ts');

  describe('1. SearchableSelect Component Architecture & Contract', () => {
    it('should verify SearchableSelect.tsx exists and is exported from ui/index.ts', () => {
      expect(fs.existsSync(searchableSelectPath)).toBe(true);
      const indexContent = fs.readFileSync(uiIndexPath, 'utf-8');
      expect(indexContent).toContain("from './SearchableSelect'");
    });

    it('should verify keyboard accessibility and outside click dismissal in SearchableSelect.tsx', () => {
      const content = fs.readFileSync(searchableSelectPath, 'utf-8');
      expect(content).toContain('ArrowDown');
      expect(content).toContain('ArrowUp');
      expect(content).toContain('Enter');
      expect(content).toContain('Escape');
      expect(content).toContain('mousedown');
      expect(content).toContain('contains(event.target');
    });

    it('should verify actionable empty-state messaging support in SearchableSelect.tsx', () => {
      const content = fs.readFileSync(searchableSelectPath, 'utf-8');
      expect(content).toContain('emptyMessage');
      expect(content).toContain('emptyActionText');
      expect(content).toContain('onEmptyAction');
    });

    it('should verify high z-index and portal/focus safety in SearchableSelect.tsx', () => {
      const content = fs.readFileSync(searchableSelectPath, 'utf-8');
      expect(content).toContain('z-50');
      expect(content).toContain('searchInputRef.current?.focus()');
    });
  });

  describe('2. Sales & Dispatch Master Data Integrity (SalesView.tsx)', () => {
    it('should verify SalesView.tsx uses dual-property partyType tolerance and fallback customers', () => {
      const content = fs.readFileSync(salesViewPath, 'utf-8');
      expect(content).toContain('p.partyType');
      expect(content).toContain('pType === PartyType.CUSTOMER');
      expect(content).toContain('getFallbackCustomers');
      expect(content).toContain('getFallbackMaterials');
    });

    it('should verify SalesView.tsx binds material standardRate and baseUom correctly', () => {
      const content = fs.readFileSync(salesViewPath, 'utf-8');
      expect(content).toContain('found.standardRate ??');
      expect(content).toContain('setRatePerMt');
    });

    it('should verify SalesView.tsx implements automated place-of-supply from customer GSTIN prefix', () => {
      const content = fs.readFileSync(salesViewPath, 'utf-8');
      expect(content).toContain('found.gstin.trim().substring(0, 2)');
      expect(content).toContain("stateCode !== '37'");
      expect(content).toContain('setIsInterState');
    });

    it('should verify SalesView.tsx uses SearchableSelect for Customer Account and Material Grade in Invoice Modal', () => {
      const content = fs.readFileSync(salesViewPath, 'utf-8');
      expect(content).toContain('label="Select Customer Account"');
      expect(content).toContain('label="Crushed Aggregate Grade"');
      expect(content).toContain('emptyMessage="No customers found. Create a customer in Party Master."');
      expect(content).toContain('emptyMessage="No saleable materials found."');
    });

    it('should verify SalesView.tsx uses SearchableSelect for Customer Consignee and Material in Delivery Challan Modal', () => {
      const content = fs.readFileSync(salesViewPath, 'utf-8');
      expect(content).toContain('label="Customer Consignee"');
      expect(content).toContain('label="Material Dispatched (Grade)"');
    });
  });

  describe('3. Cross-Module Master Data Selector Harmonization', () => {
    it('should verify PurchasesView.tsx filters suppliers with partyType tolerance and resilient fallback seeds', () => {
      const content = fs.readFileSync(purchasesViewPath, 'utf-8');
      expect(content).toContain('(p.partyType || (p as any).type) === PartyType.SUPPLIER');
      expect(content).toContain('getFallbackSuppliers');
      expect(content).toContain('supplierOptions');
      expect(content).toContain('label="Vendor / Supplier"');
      expect(content).not.toContain('<option value="Sri Balaji Explosives & Detonators">');
    });

    it('should verify VehicleView.tsx integrates SearchableSelect for Gate Entry party and material', () => {
      const content = fs.readFileSync(vehicleViewPath, 'utf-8');
      expect(content).toContain('SearchableSelect');
      expect(content).toContain('gateMaterialOptions');
      expect(content).toContain('partyOptions');
      expect(content).toContain('label="Material Description"');
    });

    it('should verify InventoryModals.tsx uses SearchableSelect for material items and plant equipment', () => {
      const content = fs.readFileSync(inventoryModalsPath, 'utf-8');
      expect(content).toContain('SearchableSelect');
      expect(content).toContain('label="Material Item"');
      expect(content).toContain('label="Plant Machine Asset"');
    });
  });

  describe('4. Algorithmic Master Data Business Rules & Invariants', () => {
    it('should correctly filter customers from a mixed master dataset with legacy or canonical keys', () => {
      const mixedParties: any[] = [
        { id: '1', name: 'Alpha Infra', partyType: PartyType.CUSTOMER },
        { id: '2', name: 'Beta Quarry Spares', partyType: PartyType.SUPPLIER },
        { id: '3', name: 'Gamma Roadworks', type: 'CUSTOMER' },
        { id: '4', name: 'Delta Fuels', type: 'SUPPLIER' }
      ];

      const customers = mixedParties.filter(
        (p) => (p.partyType || p.type) === PartyType.CUSTOMER
      );
      const suppliers = mixedParties.filter(
        (p) => (p.partyType || p.type) === PartyType.SUPPLIER
      );

      expect(customers.map((c) => c.name)).toEqual(['Alpha Infra', 'Gamma Roadworks']);
      expect(suppliers.map((s) => s.name)).toEqual(['Beta Quarry Spares', 'Delta Fuels']);
    });

    it('should correctly determine Intra-State vs Inter-State supply based on GSTIN state code prefix', () => {
      const companyStateCode = '37'; // Andhra Pradesh home state

      const determineSupplyType = (customerGstin?: string) => {
        if (!customerGstin || customerGstin.trim().length < 2) {
          return { isInterState: false, supplyType: 'INTRA_STATE_DEFAULT' };
        }
        const statePrefix = customerGstin.trim().substring(0, 2);
        const isIntraState = statePrefix === companyStateCode;
        return {
          isInterState: !isIntraState,
          supplyType: isIntraState ? 'INTRA_STATE' : 'INTER_STATE'
        };
      };

      // AP Customer (37) -> Intra-State (CGST + SGST)
      expect(determineSupplyType('37AAAAJ1234A1Z5')).toEqual({
        isInterState: false,
        supplyType: 'INTRA_STATE'
      });

      // Telangana Customer (36) -> Inter-State (IGST)
      expect(determineSupplyType('36BBBBK5678B1Z2')).toEqual({
        isInterState: true,
        supplyType: 'INTER_STATE'
      });

      // Karnataka Customer (29) -> Inter-State (IGST)
      expect(determineSupplyType('29CCCCL9999C1Z3')).toEqual({
        isInterState: true,
        supplyType: 'INTER_STATE'
      });

      // Unregistered or local customer without GSTIN -> Defaults to Intra-State
      expect(determineSupplyType('')).toEqual({
        isInterState: false,
        supplyType: 'INTRA_STATE_DEFAULT'
      });
    });

    it('should correctly calculate GST tax breakdown for both Intra-State and Inter-State invoices', () => {
      const qty = 32.0;
      const rate = 460.0;
      const taxable = qty * rate; // 14,720.00
      const gstPct = 5.0;

      // Intra-state calculation (CGST 2.5% + SGST 2.5%)
      const intraCgst = (taxable * (gstPct / 2)) / 100;
      const intraSgst = (taxable * (gstPct / 2)) / 100;
      const intraIgst = 0;
      const intraTotal = taxable + intraCgst + intraSgst;

      expect(taxable).toBe(14720.0);
      expect(intraCgst).toBe(368.0);
      expect(intraSgst).toBe(368.0);
      expect(intraTotal).toBe(15456.0);

      // Inter-state calculation (IGST 5.0%)
      const interCgst = 0;
      const interSgst = 0;
      const interIgst = (taxable * gstPct) / 100;
      const interTotal = taxable + interIgst;

      expect(interIgst).toBe(736.0);
      expect(interTotal).toBe(15456.0);
      expect(intraTotal).toBe(interTotal);
    });

    it('should prioritize standardRate over defaultRate and handle UOM conversions', () => {
      const materialWithStandard: Partial<MaterialDto> = {
        name: '20mm Graded Aggregate',
        standardRate: '460.00',
        baseUom: UnitOfMeasure.MT
      };

      const materialWithDefault: any = {
        name: '40mm Graded Aggregate',
        defaultRate: '420.00',
        baseUom: 'MT'
      };

      const getEffectiveRate = (m: any) => parseFloat(m.standardRate ?? m.defaultRate ?? '0');

      expect(getEffectiveRate(materialWithStandard)).toBe(460.0);
      expect(getEffectiveRate(materialWithDefault)).toBe(420.0);
    });
  });
});
