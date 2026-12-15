export enum VehicleCategory {
  TIPPER = 'TIPPER',
  DUMPER = 'DUMPER',
  TRACTOR = 'TRACTOR',
  MULTI_AXLE_TRUCK = 'MULTI_AXLE_TRUCK',
  TRAILER = 'TRAILER',
  LIGHT_COMMERCIAL = 'LIGHT_COMMERCIAL',
  OTHER = 'OTHER'
}

export enum VehicleOwnership {
  OWN_FLEET = 'OWN_FLEET',
  CUSTOMER_VEHICLE = 'CUSTOMER_VEHICLE',
  SUPPLIER_VEHICLE = 'SUPPLIER_VEHICLE',
  HIRED_TRANSPORTER = 'HIRED_TRANSPORTER'
}

export enum TripDirection {
  INWARD = 'INWARD',
  OUTWARD = 'OUTWARD'
}

export enum TripPurpose {
  RAW_MATERIAL_INWARD = 'RAW_MATERIAL_INWARD',
  FINISHED_GOODS_DISPATCH = 'FINISHED_GOODS_DISPATCH',
  DIESEL_STORES_INWARD = 'DIESEL_STORES_INWARD',
  EQUIPMENT_MAINTENANCE = 'EQUIPMENT_MAINTENANCE',
  WASTE_REMOVAL = 'WASTE_REMOVAL',
  VISITOR_GENERAL = 'VISITOR_GENERAL'
}

export enum TripStatus {
  GATE_ENTERED = 'GATE_ENTERED',
  FIRST_WEIGHMENT = 'FIRST_WEIGHMENT',
  LOADING_UNLOADING = 'LOADING_UNLOADING',
  SECOND_WEIGHMENT = 'SECOND_WEIGHMENT',
  QUANTITY_VERIFIED = 'QUANTITY_VERIFIED',
  GATE_PASS_ISSUED = 'GATE_PASS_ISSUED',
  GATE_EXITED = 'GATE_EXITED',
  CANCELLED = 'CANCELLED'
}

export enum WeighbridgeMode {
  ON_SITE = 'ON_SITE',       // Mode A: Physical Electronic Indicator Gross - Tare = Net
  EXTERNAL = 'EXTERNAL',     // Mode B: External slip verified
  MANUAL = 'MANUAL'          // Mode C: No weighbridge, manual volumetric / approved MT
}

export enum MeasurementBasis {
  ELECTRONIC_WEIGHBRIDGE = 'ELECTRONIC_WEIGHBRIDGE',
  EXTERNAL_SLIP = 'EXTERNAL_SLIP',
  MANUAL_VOLUMETRIC_BRASS = 'MANUAL_VOLUMETRIC_BRASS',
  MANUAL_VOLUMETRIC_CFT = 'MANUAL_VOLUMETRIC_CFT',
  MANUAL_ESTIMATED_MT = 'MANUAL_ESTIMATED_MT'
}

export interface VehicleDto {
  id: string;
  companyId: string;
  vehicleNumber: string; // e.g. AP05TG1234
  category: VehicleCategory;
  ownership: VehicleOwnership;
  ownerPartyId?: string;
  ownerPartyName?: string;
  transporterName?: string;
  grossVehicleWeightCapacityMt: number;
  defaultTareWeightMt?: number; // Operational non-binding reference only
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DriverDto {
  id: string;
  companyId: string;
  name: string;
  phone: string;
  licenceNumber?: string;
  assignedVehicleId?: string;
  assignedVehicleNumber?: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeighmentTicketDto {
  id: string;
  ticketNumber: string;
  companyId: string;
  tripId: string;
  vehicleNumber: string;
  mode: WeighbridgeMode;
  measurementBasis: MeasurementBasis;
  grossWeightMt?: number;
  tareWeightMt?: number;
  netWeightMt: number;
  weighbridgeOperatorId?: string;
  weighbridgeOperatorName?: string;
  externalWeighbridgeName?: string;
  externalSlipNumber?: string;
  externalSlipDate?: string;
  manualUom?: string;
  manualQuantity?: number;
  manualApprovedBy?: string;
  manualReason?: string;
  ticketTimestamp: string;
  isManualReading: boolean;
}

export interface GateEntryDto {
  id: string;
  gateEntryNumber: string;
  companyId: string;
  vehicleId?: string;
  vehicleNumber: string;
  driverId?: string;
  driverName: string;
  driverPhone?: string;
  transporterName?: string;
  direction: TripDirection;
  purpose: TripPurpose;
  materialId?: string;
  materialName?: string;
  partyId?: string;
  partyName?: string;
  referenceDocNumber?: string;
  entryTimestamp: string;
  entryOperatorId: string;
  entryOperatorName: string;
  status: TripStatus;
  measurementMode: WeighbridgeMode;
  firstWeightMt?: number;
  firstWeightTimestamp?: string;
  secondWeightMt?: number;
  secondWeightTimestamp?: string;
  netWeightMt?: number;
  weighmentTicketId?: string;
  weighmentTicket?: WeighmentTicketDto;
  notes?: string;
}

export interface GateExitDto {
  id: string;
  gateEntryId: string;
  gatePassNumber: string;
  exitTimestamp: string;
  exitOperatorId: string;
  exitOperatorName: string;
  verifiedQuantityMt: number;
  linkedTransactionType?: string; // 'PURCHASE_INWARD' | 'SALES_DISPATCH' | 'STORE_RECEIPT'
  linkedTransactionId?: string;
  linkedTransactionNumber?: string;
  turnaroundMinutes: number;
  supervisorApprovalNote?: string;
}

export interface GateTripDto {
  id: string;
  tripNumber: string;
  companyId: string;
  vehicleId?: string;
  vehicleNumber: string;
  driverId?: string;
  driverName: string;
  driverPhone?: string;
  transporterName?: string;
  direction: TripDirection;
  purpose: TripPurpose;
  materialId?: string;
  materialName?: string;
  partyId?: string;
  partyName?: string;
  referenceDocNumber?: string;
  entryTimestamp: string;
  exitTimestamp?: string;
  status: TripStatus;
  measurementMode: WeighbridgeMode;
  grossWeightMt?: number;
  tareWeightMt?: number;
  netWeightMt?: number;
  weighmentTicketId?: string;
  weighmentTicket?: WeighmentTicketDto;
  gatePassNumber?: string;
  turnaroundMinutes?: number;
  entryOperatorName: string;
  exitOperatorName?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleSettingsDto {
  companyId: string;
  activeWeighbridgeMode: WeighbridgeMode;
  tareTolerancePercent: number; // e.g. 2.0%
  turnaroundThresholdMinutes: number; // e.g. 60
  gatePassPrefix: string; // e.g. 'GP-'
  allowManualOverride: boolean;
  hardwareIntegrationEnabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface VehicleTurnaroundSummaryDto {
  date: string;
  totalTrips: number;
  completedTrips: number;
  averageTurnaroundMinutes: number;
  tripsExceedingThreshold: number;
  vehiclesInsideCurrently: number;
  todayInwardMt: number;
  todayOutwardMt: number;
}
