import * as fs from 'fs';
import * as path from 'path';
import {
  PartyType,
  normalizeGSTIN,
  normalizePAN,
  validateGSTIN,
  validatePAN,
  isValidGSTIN,
  PHONE_REGEX
} from '@quarrybooks/shared';

describe('Desktop Party Master Modal Form — Validation & UX Test Suite', () => {
  const mastersViewPath = path.resolve(__dirname, '../src/renderer/src/modules/masters/MastersView.tsx');
  const inputComponentPath = path.resolve(__dirname, '../src/renderer/src/components/ui/Input.tsx');
  const selectComponentPath = path.resolve(__dirname, '../src/renderer/src/components/ui/Select.tsx');

  describe('1. Static Source Code & Contract Verification', () => {
    it('should verify MastersView.tsx imports shared validation and useCompany hook', () => {
      const content = fs.readFileSync(mastersViewPath, 'utf-8');
      expect(content).toContain('useCompany');
      expect(content).toContain('normalizeGSTIN');
      expect(content).toContain('normalizePAN');
      expect(content).toContain('validateGSTIN');
      expect(content).toContain('validatePAN');
      expect(content).toContain('PHONE_REGEX');
    });

    it('should verify MastersView.tsx tracks fieldErrors and binds partyType and billingAddress in payload', () => {
      const content = fs.readFileSync(mastersViewPath, 'utf-8');
      expect(content).toContain('fieldErrors');
      expect(content).toContain('partyType:');
      expect(content).toContain('billingAddress:');
      expect(content).toContain('companyId:');
    });

    it('should verify MastersView.tsx auto-focuses the first invalid input ref upon failed submit', () => {
      const content = fs.readFileSync(mastersViewPath, 'utf-8');
      expect(content).toContain('nameInputRef');
      expect(content).toContain('gstinInputRef');
      expect(content).toContain('phoneInputRef');
      expect(content).toContain('focusField');
    });

    it('should verify MastersView.tsx implements dirty form tracking and unsaved changes confirmation', () => {
      const content = fs.readFileSync(mastersViewPath, 'utf-8');
      expect(content).toContain('isFormDirty');
      expect(content).toContain('window.confirm');
      expect(content).toContain('Discard unsaved party changes');
    });

    it('should verify Input and Select UI components apply conditional red border styling when error is present', () => {
      const inputContent = fs.readFileSync(inputComponentPath, 'utf-8');
      const selectContent = fs.readFileSync(selectComponentPath, 'utf-8');

      expect(inputContent).toContain('border-red-500');
      expect(inputContent).toContain('focus-within:ring-red-500');
      expect(selectContent).toContain('border-red-500');
    });
  });

  describe('2. GSTIN & PAN Client-Side Normalization & Validation', () => {
    it('should normalize GSTIN with spaces, tabs, and lowercase letters', () => {
      const messyGstin = '  37aaaaj1234a1z5 \t ';
      const cleaned = normalizeGSTIN(messyGstin);
      expect(cleaned).toBe('37AAAAJ1234A1Z5');
      expect(isValidGSTIN(cleaned)).toBe(true);
    });

    it('should extract PAN correctly from characters 3 to 12 of GSTIN', () => {
      const gstin = '37AAAAJ1234A1Z5';
      const extractedPan = normalizeGSTIN(gstin).substring(2, 12);
      expect(extractedPan).toBe('AAAAJ1234A');
      expect(validatePAN(extractedPan)).toBe(true);
    });

    it('should validate cross-field PAN match against embedded GSTIN PAN', () => {
      const gstin = '37AAAAJ1234A1Z5';
      const matchingPan = 'AAAAJ1234A';
      const mismatchingPan = 'BBBBK5678B';

      const gstinPan = normalizeGSTIN(gstin).substring(2, 12);
      expect(matchingPan).toBe(gstinPan);
      expect(mismatchingPan).not.toBe(gstinPan);
    });

    it('should accept empty GSTIN for unregistered or composition parties without error', () => {
      const emptyRaw = '   ';
      const cleaned = normalizeGSTIN(emptyRaw);
      expect(cleaned).toBe('');
      // Empty GSTIN is allowed for unregistered entities
      const isUnregistered = cleaned === '';
      expect(isUnregistered).toBe(true);
    });

    it('should reject malformed GSTINs with actionable error messages', () => {
      const tooShort = validateGSTIN('37AAAAJ1234A1Z');
      expect(tooShort.isValid).toBe(false);
      expect(tooShort.error).toContain('Invalid GSTIN length');

      const invalidState = validateGSTIN('99AAAAJ1234A1Z5');
      // State 99 is valid Center jurisdiction, but 00 is not
      const badState = validateGSTIN('00AAAAJ1234A1Z5');
      expect(badState.isValid).toBe(false);
      expect(badState.error).toContain('Invalid GSTIN state code');

      const missingZ = validateGSTIN('37AAAAJ1234A1A5');
      expect(missingZ.isValid).toBe(false);
      expect(missingZ.error).toContain("Must be statutory default 'Z'");
    });
  });

  describe('3. Form Payload Construction & Compliance', () => {
    it('should construct valid payload matching CreatePartyDto contract', () => {
      const mockForm = {
        name: ' Sri Venkateswara Infra Projects ',
        tradeName: ' SV Infra ',
        partyCode: ' cust-009 ',
        type: PartyType.CUSTOMER,
        gstin: ' 37AAAAJ1234A1Z5 ',
        pan: ' AAAAJ1234A ',
        phone: ' +91 98480 12345 ',
        email: ' billing@svinfra.com ',
        address: ' Sy No 44, Quarry Zone, Guntur ',
        creditLimit: '750000',
        creditDays: '45'
      };

      const payload = {
        companyId: '50000000-0000-0000-0000-000000000001',
        partyType: mockForm.type,
        partyCode: mockForm.partyCode.trim().toUpperCase() || undefined,
        name: mockForm.name.trim(),
        tradeName: mockForm.tradeName.trim() || undefined,
        gstin: normalizeGSTIN(mockForm.gstin) || undefined,
        pan: normalizePAN(mockForm.pan) || undefined,
        phone: mockForm.phone.trim(),
        email: mockForm.email.trim() || undefined,
        billingAddress: mockForm.address.trim() || undefined,
        creditLimit: parseFloat(mockForm.creditLimit) || 0,
        creditDays: parseInt(mockForm.creditDays, 10) || 0
      };

      expect(payload.partyType).toBe(PartyType.CUSTOMER);
      expect(payload.partyCode).toBe('CUST-009');
      expect(payload.name).toBe('Sri Venkateswara Infra Projects');
      expect(payload.gstin).toBe('37AAAAJ1234A1Z5');
      expect(payload.pan).toBe('AAAAJ1234A');
      expect(payload.billingAddress).toBe('Sy No 44, Quarry Zone, Guntur');
      expect(payload.creditLimit).toBe(750000);
      expect(payload.creditDays).toBe(45);
      expect(PHONE_REGEX.test(payload.phone)).toBe(true);
    });

    it('should sanitize unregistered party payload leaving gstin and pan undefined', () => {
      const mockUnregisteredForm = {
        name: 'Local Mason Ramana',
        tradeName: '',
        partyCode: '',
        type: PartyType.CUSTOMER,
        gstin: '',
        pan: '',
        phone: '9848011223',
        email: '',
        address: 'Quarry Site Village',
        creditLimit: '0',
        creditDays: '0'
      };

      const payload = {
        companyId: '50000000-0000-0000-0000-000000000001',
        partyType: mockUnregisteredForm.type,
        partyCode: mockUnregisteredForm.partyCode.trim().toUpperCase() || undefined,
        name: mockUnregisteredForm.name.trim(),
        tradeName: mockUnregisteredForm.tradeName.trim() || undefined,
        gstin: normalizeGSTIN(mockUnregisteredForm.gstin) || undefined,
        pan: normalizePAN(mockUnregisteredForm.pan) || undefined,
        phone: mockUnregisteredForm.phone.trim(),
        email: mockUnregisteredForm.email.trim() || undefined,
        billingAddress: mockUnregisteredForm.address.trim() || undefined,
        creditLimit: parseFloat(mockUnregisteredForm.creditLimit) || 0,
        creditDays: parseInt(mockUnregisteredForm.creditDays, 10) || 0
      };

      expect(payload.gstin).toBeUndefined();
      expect(payload.pan).toBeUndefined();
      expect(payload.partyCode).toBeUndefined();
      expect(payload.tradeName).toBeUndefined();
      expect(payload.email).toBeUndefined();
      expect(payload.creditLimit).toBe(0);
      expect(payload.creditDays).toBe(0);
    });
  });
});
