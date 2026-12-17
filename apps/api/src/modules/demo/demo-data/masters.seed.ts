import {
  MaterialCategory,
  PartyDto,
  PartyType,
  UnitOfMeasure,
  VehicleCategory,
  VehicleOwnership
} from '@quarrybooks/shared';
import { PartyService } from '../../masters/party.service';
import { MaterialService } from '../../masters/material.service';
import { AccountsService } from '../../masters/accounts.service';
import { VehiclesService } from '../../vehicles/vehicles.service';

export interface SeededMastersContext {
  companyId: string;
  fyId: string;
  customers: PartyDto[];
  suppliers: PartyDto[];
  transporters: PartyDto[];
  materialsByKey: Record<string, { id: string; name: string; hsnCode: string; uom: string; rate: number }>;
  bankLedgerIds: string[];
  cashLedgerId: string;
  expenseLedgerIds: string[];
  vehicleNumbers: string[];
}

export async function seedDemoMasters(
  companyId: string,
  fyId: string,
  partyService: PartyService,
  materialService: MaterialService,
  accountsService: AccountsService,
  vehiclesService: VehiclesService
): Promise<SeededMastersContext> {
  // 1. Ensure 3rd Bank Account (ICICI Bank) + 10 Expense Heads exist
  const existingLedgers = await accountsService.getAllLedgers(companyId);
  const existingCodes = new Set(existingLedgers.map((l) => l.code));

  const extraLedgers: Array<{ groupId: string; code: string; name: string; openingBalance: string; balanceType: 'DR' | 'CR' }> = [
    { groupId: '40000000-0000-0000-0000-000000000014', code: 'LED-EXP-LOADING', name: 'Loading & Unloading Wages', openingBalance: '0.00', balanceType: 'DR' },
    { groupId: '40000000-0000-0000-0000-000000000015', code: 'LED-EXP-OFFICE', name: 'Office & Admin Expenses', openingBalance: '0.00', balanceType: 'DR' },
    { groupId: '40000000-0000-0000-0000-000000000014', code: 'LED-EXP-VEHMAINT', name: 'Vehicle Maintenance & Tyres', openingBalance: '0.00', balanceType: 'DR' },
    { groupId: '40000000-0000-0000-0000-000000000014', code: 'LED-EXP-SITE', name: 'Quarry Site & Camp Expenses', openingBalance: '0.00', balanceType: 'DR' },
    { groupId: '40000000-0000-0000-0000-000000000014', code: 'LED-EXP-LUBRICANT', name: 'Lubricants & Greasing', openingBalance: '0.00', balanceType: 'DR' }
  ];

  for (const l of extraLedgers) {
    if (!existingCodes.has(l.code)) {
      await accountsService.createLedger(
        {
          companyId,
          groupId: l.groupId,
          code: l.code,
          name: l.name,
          openingBalance: l.openingBalance,
          balanceType: l.balanceType
        },
        'demo-seed'
      );
    }
  }

  const existingBanks = await accountsService.getBankAccounts(companyId);
  if (!existingBanks.some((b) => b.bankName.includes('ICICI'))) {
    await accountsService.createBankAccount(
      {
        companyId,
        accountName: 'ICICI Current A/c 004805009124',
        bankName: 'ICICI Bank',
        accountNumber: '004805009124',
        ifscCode: 'ICIC0000048',
        branch: 'Kakinada Main',
        openingBalance: '0.00'
      },
      'demo-seed'
    );
  }

  const allLedgers = await accountsService.getAllLedgers(companyId);

  const bankLedgerIds = allLedgers
    .filter((l) => l.groupId === '40000000-0000-0000-0000-000000000002')
    .map((l) => l.id);
  const cashLedgerId =
    allLedgers.find((l) => l.code === 'LED-CASH-01')?.id || '90000000-0000-0000-0000-000000000001';
  const expenseLedgerIds = allLedgers
    .filter(
      (l) =>
        l.groupId === '40000000-0000-0000-0000-000000000014' ||
        l.groupId === '40000000-0000-0000-0000-000000000015'
    )
    .map((l) => l.id);

  // 2. Seed 25 Customers, 20 Suppliers, 10 Transporters
  const existingParties = await partyService.getAllParties();
  const existingPartyNames = new Set(existingParties.map((p) => p.name.toLowerCase()));

  const customerDefs = [
    { name: 'Sri Rama Traders', gstin: '37AABCR1101A1Z5', creditLimit: '500000.00', creditDays: 15, site: 'Rajahmundry Highway Site' },
    { name: 'Sai Constructions', gstin: '37AABCS1102B1Z2', creditLimit: '800000.00', creditDays: 30, site: 'Kakinada Port Road' },
    { name: 'Lakshmi Infrastructure', gstin: '37AABCL1103C1Z9', creditLimit: '250000.00', creditDays: 20, site: 'Polavaram Canal Works' },
    { name: 'Godavari Builders', gstin: '37AABCG1104D1Z6', creditLimit: '1200000.00', creditDays: 30, site: 'Dowleswaram Bridge' },
    { name: 'Srinivasa Enterprises', gstin: '37AABCS1105E1Z3', creditLimit: '900000.00', creditDays: 30, site: 'Samalkot Industrial Park' },
    { name: 'Krishna Developers', gstin: '37AABCK1106F1Z0', creditLimit: '750000.00', creditDays: 25, site: 'Vijayawada Ring Road' },
    { name: 'Balaji Constructions', gstin: '37AABCB1107G1Z7', creditLimit: '600000.00', creditDays: 30, site: 'Anakapalli NH-16' },
    { name: 'Coastal Infra Projects', gstin: '37AABCC1108H1Z4', creditLimit: '1500000.00', creditDays: 45, site: 'Visakhapatnam Port' },
    { name: 'Nagarjuna RMC & Infra', gstin: '37AABCN1109I1Z1', creditLimit: '1000000.00', creditDays: 30, site: 'Guntur RMC Batching Plant' },
    { name: 'Vamsi Civil Contractors', gstin: '37AABCV1110J1Z8', creditLimit: '450000.00', creditDays: 15, site: 'Peddapuram Bypass' },
    { name: 'Tirumala Roadlines', gstin: '37AABCT1111K1Z5', creditLimit: '700000.00', creditDays: 30, site: 'Tuni Highway Expansion' },
    { name: 'Kaveri Ready Mix Concrete', gstin: '37AABCK1112L1Z2', creditLimit: '1100000.00', creditDays: 30, site: 'Rajahmundry RMC Unit' },
    { name: 'Vijaya Concrete Products', gstin: '37AABCV1113M1Z9', creditLimit: '550000.00', creditDays: 20, site: 'Mandapeta Block Yard' },
    { name: 'Srikanth Infra & Bridges', gstin: '37AABCS1114N1Z6', creditLimit: '950000.00', creditDays: 30, site: 'Amalapuram Bridge' },
    { name: 'Pragathi Engineering Co', gstin: '37AABCP1115O1Z3', creditLimit: '650000.00', creditDays: 30, site: 'Eluru Smart City' },
    { name: 'Coromandel Civil Works', gstin: '37AABCC1116P1Z0', creditLimit: '850000.00', creditDays: 30, site: 'Kakinada SEZ' },
    { name: 'Raghavendra Builders', gstin: '37AABCR1117Q1Z7', creditLimit: '400000.00', creditDays: 15, site: 'Pithapuram Housing' },
    { name: 'Deccan Aggregate Buyers', gstin: '37AABCD1118R1Z4', creditLimit: '600000.00', creditDays: 30, site: 'Jaggampeta Yard' },
    { name: 'Anjaneya Stone & RMC', gstin: '37AABCA1119S1Z1', creditLimit: '700000.00', creditDays: 30, site: 'Kovvur Concrete Plant' },
    { name: 'Navayuga Sub-Contractors', gstin: '37AABCN1120T1Z8', creditLimit: '1400000.00', creditDays: 45, site: 'Polavaram Spillway' },
    { name: 'Amaravati Infra Build', gstin: '37AABCA1121U1Z5', creditLimit: '900000.00', creditDays: 30, site: 'Mangalagiri Site' },
    { name: 'Surya Precast Solutions', gstin: '37AABCS1122V1Z2', creditLimit: '500000.00', creditDays: 20, site: 'Bhimavaram Precast' },
    { name: 'Gouthami Constructions', gstin: '37AABCG1123W1Z9', creditLimit: '650000.00', creditDays: 30, site: 'Ravulapalem Site' },
    { name: 'Padmavathi Builders', gstin: '37AABCP1124X1Z6', creditLimit: '450000.00', creditDays: 15, site: 'Tanuku Township' }
  ];

  for (let i = 0; i < customerDefs.length; i++) {
    const c = customerDefs[i];
    if (!existingPartyNames.has(c.name.toLowerCase())) {
      await partyService.createParty(
        {
          companyId,
          partyType: PartyType.CUSTOMER,
          name: c.name,
          phone: `+91 98481 ${String(10000 + i)}`,
          gstin: c.gstin,
          creditLimit: c.creditLimit,
          creditDays: c.creditDays,
          deliverySite: c.site,
          billingAddress: `${c.site}, Andhra Pradesh`,
          openingBalance: '0.00',
          balanceType: 'DR'
        },
        'demo-seed'
      );
      existingPartyNames.add(c.name.toLowerCase());
    }
  }

  const supplierDefs = [
    { name: 'Krishna Fuels', gstin: '37AABCK2101A1Z5', creditDays: 15 },
    { name: 'Venkateswara Transport', gstin: '37AABCV2102B1Z2', creditDays: 15 },
    { name: 'Sri Durga Stone Suppliers', gstin: '37AABCS2103C1Z9', creditDays: 30 },
    { name: 'Godavari Machinery', gstin: '37AABCG2104D1Z6', creditDays: 30 },
    { name: 'Andhra Industrial Spares', gstin: '37AABCA2105E1Z3', creditDays: 30 },
    { name: 'Eastern Quarry Explosives', gstin: '37AABCE2106F1Z0', creditDays: 30 },
    { name: 'Kakinada Lubricants Depot', gstin: '37AABCK2107G1Z7', creditDays: 20 },
    { name: 'Rajahmundry Conveyor Systems', gstin: '37AABCR2108H1Z4', creditDays: 30 },
    { name: 'Vijayawada Jaw & Cone Parts', gstin: '37AABCV2109I1Z1', creditDays: 30 },
    { name: 'Bharat Heavy Earthmovers', gstin: '37AABCB2110J1Z8', creditDays: 45 },
    { name: 'Srinidhi Boulder Mining', gstin: '37AABCS2111K1Z5', creditDays: 30 },
    { name: 'Guntur Wire Mesh & Screens', gstin: '37AABCG2112L1Z2', creditDays: 30 },
    { name: 'Delta Electrical & Motors', gstin: '37AABCD2113M1Z9', creditDays: 30 },
    { name: 'Sai Krupa Tyre Retreaders', gstin: '37AABCS2114N1Z6', creditDays: 15 },
    { name: 'Visakha Hydraulic Services', gstin: '37AABCV2115O1Z3', creditDays: 30 },
    { name: 'Narasimha Granite Boulders', gstin: '37AABCN2116P1Z0', creditDays: 30 },
    { name: 'Apex Bearings & Belts', gstin: '37AABCA2117Q1Z7', creditDays: 30 },
    { name: 'Surya Diesel & Fleet Care', gstin: '37AABCS2118R1Z4', creditDays: 15 },
    { name: 'Coastal Crusher Consumables', gstin: '37AABCC2119S1Z1', creditDays: 30 }
  ];

  for (let i = 0; i < supplierDefs.length; i++) {
    const s = supplierDefs[i];
    if (!existingPartyNames.has(s.name.toLowerCase())) {
      await partyService.createParty(
        {
          companyId,
          partyType: PartyType.SUPPLIER,
          name: s.name,
          phone: `+91 98482 ${String(20000 + i)}`,
          gstin: s.gstin,
          creditLimit: '1500000.00',
          creditDays: s.creditDays,
          billingAddress: 'Industrial Estate, Andhra Pradesh',
          openingBalance: '0.00',
          balanceType: 'CR'
        },
        'demo-seed'
      );
      existingPartyNames.add(s.name.toLowerCase());
    }
  }

  const transporterDefs = [
    'Venkateswara Logistics',
    'Godavari Tipper Fleet',
    'Sri Sai Haulage',
    'Kakinada Freight Movers',
    'Rajahmundry Bulk Carriers',
    'NH-16 Aggregate Transport',
    'Coastal Tipper Syndicate',
    'Balaji Fleet Services',
    'East Godavari Carriers',
    'Delta Highway Movers'
  ];

  for (let i = 0; i < transporterDefs.length; i++) {
    const tName = transporterDefs[i];
    if (!existingPartyNames.has(tName.toLowerCase())) {
      await partyService.createParty(
        {
          companyId,
          partyType: PartyType.TRANSPORTER,
          name: tName,
          phone: `+91 98483 ${String(30000 + i)}`,
          creditDays: 30,
          billingAddress: 'Transport Nagar, Rajahmundry, AP',
          openingBalance: '0.00',
          balanceType: 'CR'
        },
        'demo-seed'
      );
      existingPartyNames.add(tName.toLowerCase());
    }
  }

  // 3. Seed 15 Materials
  const existingMaterials = await materialService.getAllMaterials();
  const existingMatCodes = new Set(existingMaterials.map((m) => m.code));
  const extraMaterials: Array<{
    code: string;
    name: string;
    category: MaterialCategory;
    gradeSize: string;
    hsnCode: string;
    baseUom: UnitOfMeasure;
    minStockLevel: string;
    standardRate: string;
  }> = [
    { code: 'MAT-AGG-006', name: '6mm Aggregate', category: MaterialCategory.AGGREGATE, gradeSize: '6mm', hsnCode: '25171010', baseUom: UnitOfMeasure.TONNE, minStockLevel: '150.000', standardRate: '540.00' },
    { code: 'MAT-AGG-012', name: '12mm Aggregate', category: MaterialCategory.AGGREGATE, gradeSize: '12mm', hsnCode: '25171010', baseUom: UnitOfMeasure.TONNE, minStockLevel: '150.000', standardRate: '500.00' },
    { code: 'MAT-SND-002', name: 'P-Sand (Plastering Sand)', category: MaterialCategory.MANUFACTURED_SAND, gradeSize: 'P-Sand', hsnCode: '25171020', baseUom: UnitOfMeasure.TONNE, minStockLevel: '120.000', standardRate: '610.00' },
    { code: 'MAT-AGG-GSB', name: 'GSB (Granular Sub-Base)', category: MaterialCategory.AGGREGATE, gradeSize: 'GSB', hsnCode: '25171010', baseUom: UnitOfMeasure.TONNE, minStockLevel: '250.000', standardRate: '390.00' },
    { code: 'MAT-AGG-WMM', name: 'WMM (Wet Mix Macadam)', category: MaterialCategory.AGGREGATE, gradeSize: 'WMM', hsnCode: '25171010', baseUom: UnitOfMeasure.TONNE, minStockLevel: '250.000', standardRate: '420.00' },
    { code: 'MAT-CON-LUB', name: 'Industrial Gear & Hydraulic Lubricants', category: MaterialCategory.CONSUMABLES, gradeSize: '20L', hsnCode: '27101980', baseUom: UnitOfMeasure.LITRE, minStockLevel: '200.000', standardRate: '240.00' },
    { code: 'MAT-SPR-BLT', name: 'Conveyor Belts 800mm', category: MaterialCategory.SPARE_PARTS, gradeSize: '800mm', hsnCode: '40101210', baseUom: UnitOfMeasure.PIECE, minStockLevel: '5.000', standardRate: '14500.00' },
    { code: 'MAT-SPR-JAW', name: 'Crusher Spare Parts (Jaw & Mantle)', category: MaterialCategory.SPARE_PARTS, gradeSize: 'Heavy', hsnCode: '84749000', baseUom: UnitOfMeasure.PIECE, minStockLevel: '4.000', standardRate: '42000.00' }
  ];

  for (const m of extraMaterials) {
    if (!existingMatCodes.has(m.code)) {
      await materialService.createMaterial({ ...m, companyId }, 'demo-seed');
      existingMatCodes.add(m.code);
    }
  }

  const allMaterials = await materialService.getAllMaterials();
  const findMat = (substr: string) => {
    const found = allMaterials.find((m) => m.name.toLowerCase().includes(substr.toLowerCase()));
    return {
      id: found?.id || allMaterials[0].id,
      name: found?.name || allMaterials[0].name,
      hsnCode: found?.hsnCode || '25171010',
      uom: found?.baseUom || 'Tonne',
      rate: parseFloat(found?.standardRate || '480')
    };
  };

  const materialsByKey = {
    boulders: findMat('raw stone boulders'),
    agg6: findMat('6mm'),
    agg10: findMat('10mm'),
    agg12: findMat('12mm'),
    agg20: findMat('20mm'),
    agg40: findMat('40mm'),
    msand: findMat('m-sand'),
    psand: findMat('p-sand'),
    dust: findMat('dust'),
    gsb: findMat('gsb'),
    wmm: findMat('wmm'),
    diesel: findMat('diesel'),
    lubricant: findMat('lubricant'),
    belt: findMat('conveyor'),
    spares: findMat('crusher spare')
  };

  // 4. Seed 15 Vehicles & 10 Drivers
  const existingVehicles = await vehiclesService.getVehicles(companyId);
  const existingVehNums = new Set(existingVehicles.map((v) => v.vehicleNumber));
  const extraVehicles = [
    { num: 'AP05TG2041', cat: VehicleCategory.TIPPER, own: VehicleOwnership.OWN_FLEET, cap: 35, tare: 12.4 },
    { num: 'AP05TG2042', cat: VehicleCategory.TIPPER, own: VehicleOwnership.OWN_FLEET, cap: 35, tare: 12.6 },
    { num: 'AP05UB3310', cat: VehicleCategory.MULTI_AXLE_TRUCK, own: VehicleOwnership.HIRED_TRANSPORTER, cap: 42, tare: 14.5 },
    { num: 'AP05UB4412', cat: VehicleCategory.MULTI_AXLE_TRUCK, own: VehicleOwnership.CUSTOMER_VEHICLE, cap: 40, tare: 14.2 },
    { num: 'AP39TC5519', cat: VehicleCategory.TIPPER, own: VehicleOwnership.OWN_FLEET, cap: 31, tare: 11.8 },
    { num: 'AP39TC6620', cat: VehicleCategory.DUMPER, own: VehicleOwnership.HIRED_TRANSPORTER, cap: 38, tare: 13.4 },
    { num: 'AP05VK7721', cat: VehicleCategory.DUMPER, own: VehicleOwnership.CUSTOMER_VEHICLE, cap: 38, tare: 13.2 },
    { num: 'AP05VK8832', cat: VehicleCategory.TIPPER, own: VehicleOwnership.HIRED_TRANSPORTER, cap: 35, tare: 12.5 },
    { num: 'AP16TW9011', cat: VehicleCategory.MULTI_AXLE_TRUCK, own: VehicleOwnership.CUSTOMER_VEHICLE, cap: 44, tare: 15.1 },
    { num: 'AP16TW9022', cat: VehicleCategory.TIPPER, own: VehicleOwnership.HIRED_TRANSPORTER, cap: 35, tare: 12.3 },
    { num: 'AP07TM1188', cat: VehicleCategory.DUMPER, own: VehicleOwnership.OWN_FLEET, cap: 38, tare: 13.6 },
    { num: 'AP07TM2299', cat: VehicleCategory.MULTI_AXLE_TRUCK, own: VehicleOwnership.CUSTOMER_VEHICLE, cap: 42, tare: 14.9 },
    { num: 'AP05TR3344', cat: VehicleCategory.TRACTOR, own: VehicleOwnership.CUSTOMER_VEHICLE, cap: 18, tare: 6.5 }
  ];

  for (const v of extraVehicles) {
    if (!existingVehNums.has(v.num)) {
      await vehiclesService.createVehicle(
        {
          companyId,
          vehicleNumber: v.num,
          category: v.cat,
          ownership: v.own,
          transporterName: 'Jetty Logistics',
          grossVehicleWeightCapacityMt: v.cap,
          defaultTareWeightMt: v.tare
        },
        'demo-seed'
      );
      existingVehNums.add(v.num);
    }
  }

  const existingDrivers = await vehiclesService.getDrivers(companyId);
  const existingDriverNames = new Set(existingDrivers.map((d) => d.name.toLowerCase()));
  const driverNames = [
    'Ramesh Babu',
    'Suresh Naidu',
    'Venkatesh Rao',
    'Nageswara Rao',
    'Satyanarayana Raju',
    'Prakash Reddy',
    'Srinivasulu',
    'Appa Rao',
    'Koteswara Rao',
    'Murali Krishna'
  ];

  const vehicleList = await vehiclesService.getVehicles(companyId);
  for (let i = 0; i < driverNames.length; i++) {
    if (!existingDriverNames.has(driverNames[i].toLowerCase())) {
      await vehiclesService.createDriver(
        {
          companyId,
          name: driverNames[i],
          phone: `+91 98480 ${String(10100 + i)}`,
          licenceNumber: `AP05-2020-00${1100 + i}`,
          assignedVehicleNumber: vehicleList[i % vehicleList.length]?.vehicleNumber
        },
        'demo-seed'
      );
    }
  }

  const customers = await partyService.getAllParties(PartyType.CUSTOMER);
  const suppliers = await partyService.getAllParties(PartyType.SUPPLIER);
  const transporters = await partyService.getAllParties(PartyType.TRANSPORTER);

  return {
    companyId,
    fyId,
    customers,
    suppliers,
    transporters,
    materialsByKey,
    bankLedgerIds,
    cashLedgerId,
    expenseLedgerIds,
    vehicleNumbers: vehicleList.map((v) => v.vehicleNumber)
  };
}
