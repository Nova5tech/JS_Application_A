export enum PartyType {
  CUSTOMER = 'CUSTOMER',
  SUPPLIER = 'SUPPLIER',
  TRANSPORTER = 'TRANSPORTER'
}

/**
 * Standard Indian GSTIN Regex:
 * 1-2: State Code (01-38, 97, 99)
 * 3-7: PAN 5 alphabets
 * 8-11: PAN 4 numeric digits
 * 12: PAN 1 check alphabet
 * 13: Entity Code (1-9 or A-Z)
 * 14: Default 'Z'
 * 15: Checksum alphanumeric character
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export const PHONE_REGEX = /^(\+?91[\s-]?)?[6-9]([\s-]?\d){9}$|^(\+?\d{1,4}[\s-]?)?([\s-]?\d){10,14}$/;

/**
 * Valid Indian 2-digit State / Union Territory Codes under GST
 */
export const VALID_GSTIN_STATE_CODES = new Set([
  '01', '02', '03', '04', '05', '06', '07', '08', '09', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '97', '99'
]);

/**
 * Normalizes a raw GSTIN string by removing all whitespace, tabs,
 * zero-width characters, non-breaking spaces, and hyphens, and converting to uppercase.
 */
export function normalizeGSTIN(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw.replace(/[\s\u200B\u00A0-]+/g, '').toUpperCase();
}

/**
 * Normalizes a raw PAN string by removing all whitespace and hyphens, and converting to uppercase.
 */
export function normalizePAN(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw.replace(/[\s\u200B\u00A0-]+/g, '').toUpperCase();
}

/**
 * Validates a PAN string against statutory 10-character structure.
 */
export function validatePAN(pan: string | undefined | null): boolean {
  const normalized = normalizePAN(pan);
  return PAN_REGEX.test(normalized);
}

const GST_BASE36_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Calculates the Mod-36 checksum character for the first 14 characters of a GSTIN.
 */
export function calculateGSTINChecksum(gstin14: string): string {
  if (!gstin14 || gstin14.length < 14) return '';
  const clean = normalizeGSTIN(gstin14).substring(0, 14);
  if (clean.length !== 14) return '';

  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const val = GST_BASE36_CHARS.indexOf(clean[i]);
    if (val === -1) return '';
    const factor = i % 2 === 0 ? 1 : 2;
    const prod = val * factor;
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  const rem = sum % 36;
  const check = (36 - rem) % 36;
  return GST_BASE36_CHARS[check];
}

export interface GSTINValidationResult {
  isValid: boolean;
  normalized: string;
  error?: string;
  stateCode?: string;
  pan?: string;
  isChecksumValid?: boolean;
  expectedChecksum?: string;
}

/**
 * Comprehensive GSTIN validator:
 * Checks length, state code, embedded PAN, entity code, 'Z' literal, and optional Mod-36 checksum.
 */
export function validateGSTIN(
  raw: string | undefined | null,
  options?: { requireChecksum?: boolean }
): GSTINValidationResult {
  const normalized = normalizeGSTIN(raw);

  if (!normalized) {
    return {
      isValid: false,
      normalized: '',
      error: 'GSTIN is required'
    };
  }

  if (normalized.length !== 15) {
    return {
      isValid: false,
      normalized,
      error: `Invalid GSTIN length (${normalized.length} characters). Expected exactly 15 characters (e.g., 37AAAAJ1234A1Z5)`
    };
  }

  if (!/^[0-9A-Z]{15}$/.test(normalized)) {
    return {
      isValid: false,
      normalized,
      error: 'GSTIN must contain only alphanumeric characters'
    };
  }

  const stateCode = normalized.substring(0, 2);
  if (!VALID_GSTIN_STATE_CODES.has(stateCode)) {
    return {
      isValid: false,
      normalized,
      error: `Invalid GSTIN state code '${stateCode}'. Must be a valid 2-digit Indian State/UT code (01–38)`
    };
  }

  const pan = normalized.substring(2, 12);
  if (!PAN_REGEX.test(pan)) {
    return {
      isValid: false,
      normalized,
      stateCode,
      error: `Invalid embedded PAN '${pan}'. Characters 3–12 must follow standard PAN format (e.g. AAAAJ1234A)`
    };
  }

  const entityCode = normalized[12];
  if (!/[1-9A-Z]/.test(entityCode)) {
    return {
      isValid: false,
      normalized,
      stateCode,
      pan,
      error: `Invalid entity code '${entityCode}' at 13th position. Expected 1–9 or A–Z`
    };
  }

  const zChar = normalized[13];
  if (zChar !== 'Z') {
    return {
      isValid: false,
      normalized,
      stateCode,
      pan,
      error: `Invalid 14th character '${zChar}'. Must be statutory default 'Z'`
    };
  }

  const expectedChecksum = calculateGSTINChecksum(normalized.substring(0, 14));
  const isChecksumValid = normalized[14] === expectedChecksum;

  if (options?.requireChecksum && !isChecksumValid) {
    return {
      isValid: false,
      normalized,
      stateCode,
      pan,
      isChecksumValid: false,
      expectedChecksum,
      error: `Invalid GSTIN checksum character '${normalized[14]}'. Expected '${expectedChecksum}' by Mod-36 calculation`
    };
  }

  return {
    isValid: true,
    normalized,
    stateCode,
    pan,
    isChecksumValid,
    expectedChecksum
  };
}

/**
 * Backward-compatible helper for format compliance checking.
 */
export function isValidGSTIN(gstin: string | undefined | null): boolean {
  if (!gstin) return false;
  const normalized = normalizeGSTIN(gstin);
  return GSTIN_REGEX.test(normalized) && VALID_GSTIN_STATE_CODES.has(normalized.substring(0, 2));
}

export interface PartyDto {
  id: string;
  companyId: string;
  ledgerId?: string;
  partyType: PartyType;
  partyCode: string;
  name: string;
  tradeName?: string;
  gstin?: string;
  pan?: string;
  stateCode?: string;
  contactPerson?: string;
  phone: string;
  email?: string;
  billingAddress?: string;
  deliverySite?: string;
  creditLimit: string; // Decimal string e.g. "500000.00"
  creditDays: number; // e.g. 30
  openingBalance: string;
  balanceType: 'DR' | 'CR';
  currentBalance: string;
  isActive: boolean;
}
