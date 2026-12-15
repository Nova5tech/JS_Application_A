import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

describe('OWASP ASVS L2 Encrypted Backup & Restore Verification', () => {
  const testSecretKey = 'QuarryBooks2026MasterAES256Key#!';
  const testPayload = `
    -- QUARRYBOOKS APPLICATION A FINANCIAL DUMP
    INSERT INTO companies (id, name, gstin) VALUES ('test-company', 'Jetty Stone Crusher', '37AAAAJ1234A1Z5');
    INSERT INTO vouchers (id, voucher_number, total_amount) VALUES ('v-1', 'RCPT/26-27/0001', 180000.00);
  `;

  it('should encrypt with AES-256-CBC, generate IV and valid SHA-256 checksum', () => {
    // 1. Derive 256-bit key
    const key = crypto.createHash('sha256').update(testSecretKey).digest();
    const iv = crypto.randomBytes(16);

    // 2. Encrypt
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    const encrypted = Buffer.concat([cipher.update(testPayload, 'utf8'), cipher.final()]);
    const archiveBuffer = Buffer.concat([iv, encrypted]);

    // 3. Compute Checksum
    const checksum = crypto.createHash('sha256').update(archiveBuffer).digest('hex');

    expect(archiveBuffer.length).toBeGreaterThan(16);
    expect(checksum).toHaveLength(64);

    // 4. Decrypt & Verify
    const extractedIv = archiveBuffer.subarray(0, 16);
    const extractedCipher = archiveBuffer.subarray(16);

    const decipher = crypto.createDecipheriv('aes-256-cbc', key, extractedIv);
    const decrypted = Buffer.concat([decipher.update(extractedCipher), decipher.final()]).toString('utf8');

    expect(decrypted).toEqual(testPayload);
  });

  it('should detect archive corruption or tampering via SHA-256 checksum mismatch', () => {
    const key = crypto.createHash('sha256').update(testSecretKey).digest();
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    const encrypted = Buffer.concat([cipher.update(testPayload, 'utf8'), cipher.final()]);
    const archiveBuffer = Buffer.concat([iv, encrypted]);

    const originalChecksum = crypto.createHash('sha256').update(archiveBuffer).digest('hex');

    // Tamper single byte in cipher payload
    const tamperedBuffer = Buffer.from(archiveBuffer);
    tamperedBuffer[tamperedBuffer.length - 1] ^= 0xff;

    const tamperedChecksum = crypto.createHash('sha256').update(tamperedBuffer).digest('hex');

    expect(tamperedChecksum).not.toEqual(originalChecksum);
  });

  it('should verify PowerShell backup and restore scripts exist in scripts directory', () => {
    const backupScriptPath = path.resolve(__dirname, '../../../scripts/backup.ps1');
    const restoreScriptPath = path.resolve(__dirname, '../../../scripts/restore.ps1');

    expect(fs.existsSync(backupScriptPath)).toBe(true);
    expect(fs.existsSync(restoreScriptPath)).toBe(true);

    const backupContent = fs.readFileSync(backupScriptPath, 'utf8');
    expect(backupContent).toContain('AES-256-CBC');
    expect(backupContent).toContain('SHA256');

    const restoreContent = fs.readFileSync(restoreScriptPath, 'utf8');
    expect(restoreContent).toContain('AES-256');
    expect(restoreContent).toContain('CHECKSUM MISMATCH');
  });
});
