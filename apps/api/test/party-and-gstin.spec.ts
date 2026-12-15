import { PartyService } from '../src/modules/masters/party.service';
import { AuditService } from '../src/modules/audit/audit.service';
import {
  PartyType,
  isValidGSTIN,
  normalizeGSTIN,
  validateGSTIN,
  validatePAN,
  calculateGSTINChecksum
} from '@quarrybooks/shared';

describe('Party Master & GSTIN Validation (REQ-A02 Verification)', () => {
  let partyService: PartyService;
  let auditService: AuditService;

  beforeEach(() => {
    auditService = {
      logEvent: jest.fn().mockResolvedValue({ id: 'mock-audit-id' })
    } as unknown as AuditService;

    partyService = new PartyService(auditService);
  });

  describe('Indian GSTIN Normalization & Validation', () => {
    it('should normalize formatted, spaced, and lowercase GSTINs', () => {
      expect(normalizeGSTIN(' 37 aaaaj 1234 a 1 z 5 ')).toBe('37AAAAJ1234A1Z5');
      expect(normalizeGSTIN('37-AAAAJ1234A-1-Z-5')).toBe('37AAAAJ1234A1Z5');
      expect(normalizeGSTIN('37\tAAAAJ1234A1Z5\n')).toBe('37AAAAJ1234A1Z5');
    });

    it('should validate compliant 15-character GSTINs', () => {
      expect(isValidGSTIN('37AAAAJ1234A1Z5')).toBe(true); // Valid AP state code 37
      expect(isValidGSTIN('37AABCS1429B1ZB')).toBe(true);
      expect(isValidGSTIN('29ABCDE1234F1Z5')).toBe(true); // Karnataka 29

      const res = validateGSTIN(' 37AAAAJ1234A1Z5 ');
      expect(res.isValid).toBe(true);
      expect(res.stateCode).toBe('37');
      expect(res.pan).toBe('AAAAJ1234A');
    });

    it('should reject invalid length and non-alphanumeric characters', () => {
      expect(isValidGSTIN('')).toBe(false);
      expect(isValidGSTIN('12345')).toBe(false);
      expect(isValidGSTIN('37AAAAJ1234A1Z')).toBe(false); // 14 chars
      expect(isValidGSTIN('37AAAAJ1234A1Z5EXTRA')).toBe(false); // too long

      const resShort = validateGSTIN('12345');
      expect(resShort.isValid).toBe(false);
      expect(resShort.error).toContain('Invalid GSTIN length');
    });

    it('should reject invalid state codes', () => {
      expect(isValidGSTIN('XXAAAAJ1234A1Z5')).toBe(false);
      expect(isValidGSTIN('98AAAAJ1234A1Z5')).toBe(false); // 98 is not a valid state code

      const resState = validateGSTIN('98AAAAJ1234A1Z5');
      expect(resState.isValid).toBe(false);
      expect(resState.error).toContain('Invalid GSTIN state code');
    });

    it('should reject invalid embedded PAN format', () => {
      const resBadPan = validateGSTIN('37123451234A1Z5'); // numbers in first 5 chars
      expect(resBadPan.isValid).toBe(false);
      expect(resBadPan.error).toContain('Invalid embedded PAN');
    });

    it('should reject invalid 14th character when not Z', () => {
      const resNoZ = validateGSTIN('37AAAAJ1234A1X5'); // X instead of Z
      expect(resNoZ.isValid).toBe(false);
      expect(resNoZ.error).toContain('Invalid 14th character');
    });

    it('should compute and differentiate Mod-36 checksum', () => {
      // 37AAAAJ1234A1Z checksum
      const expectedChecksum = calculateGSTINChecksum('37AAAAJ1234A1Z');
      expect(expectedChecksum).toBe('E');

      // Checksum requirement mode
      const resChecksumPass = validateGSTIN('37AAAAJ1234A1ZE', { requireChecksum: true });
      expect(resChecksumPass.isValid).toBe(true);
      expect(resChecksumPass.isChecksumValid).toBe(true);

      const resChecksumFail = validateGSTIN('37AAAAJ1234A1Z5', { requireChecksum: true });
      expect(resChecksumFail.isValid).toBe(false);
      expect(resChecksumFail.isChecksumValid).toBe(false);
      expect(resChecksumFail.error).toContain('Invalid GSTIN checksum character');
    });
  });

  describe('PAN Validation and Cross-Consistency', () => {
    it('should validate compliant 10-character PANs', () => {
      expect(validatePAN('AAAAJ1234A')).toBe(true);
      expect(validatePAN('AABCS1429B')).toBe(true);
      expect(validatePAN('aabcS1429b ')).toBe(true); // with space & lower
      expect(validatePAN('12345')).toBe(false);
      expect(validatePAN('AAAAJ12345')).toBe(false);
    });
  });

  describe('Party Master Management', () => {
    it('should create customer with credit limits and terms', async () => {
      const customer = await partyService.createParty({
        companyId: '50000000-0000-0000-0000-000000000001',
        partyType: PartyType.CUSTOMER,
        partyCode: 'CUST-NEW-01',
        name: 'Balaji ReadyMix Concrete Plant',
        gstin: '37AABCB9912D1Z9',
        phone: '+91 99887 76655',
        creditLimit: '750000.00',
        creditDays: 45
      });

      expect(customer).toBeDefined();
      expect(customer.partyCode).toBe('CUST-NEW-01');
      expect(customer.creditLimit).toBe('750000.00');
      expect(customer.creditDays).toBe(45);
      expect(customer.balanceType).toBe('DR');
    });

    it('should allow creating an unregistered party with optional empty GSTIN', async () => {
      const party = await partyService.createParty({
        companyId: '50000000-0000-0000-0000-000000000001',
        partyType: PartyType.CUSTOMER,
        partyCode: 'CUST-UNREG-01',
        name: 'Local Mason Cash Buyer',
        phone: '+91 98480 00112'
      });

      expect(party).toBeDefined();
      expect(party.gstin).toBeUndefined();
    });

    it('should reject duplicate party codes', async () => {
      await expect(
        partyService.createParty({
          companyId: '50000000-0000-0000-0000-000000000001',
          partyType: PartyType.CUSTOMER,
          partyCode: 'CUST-001', // Already seeded
          name: 'Duplicate Code Co',
          phone: '+91 91234 56789'
        })
      ).rejects.toThrow(/already exists/);
    });

    it('should reject negative credit limits', async () => {
      await expect(
        partyService.createParty({
          companyId: '50000000-0000-0000-0000-000000000001',
          partyType: PartyType.CUSTOMER,
          partyCode: 'CUST-NEG',
          name: 'Negative Credit Co',
          phone: '+91 91234 56789',
          creditLimit: '-5000.00'
        })
      ).rejects.toThrow(/Credit limit cannot be negative/);
    });
  });
});
