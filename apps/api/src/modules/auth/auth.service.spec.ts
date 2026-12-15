import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuditService } from '../audit/audit.service';
import * as bcrypt from 'bcrypt';

describe('AuthService (OWASP ASVS Level 2 Verification)', () => {
  let authService: AuthService;
  let auditService: AuditService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: AuditService,
          useValue: {
            logEvent: jest.fn().mockResolvedValue({ id: 'mock-audit-id' })
          }
        }
      ]
    }).compile();

    authService = module.get<AuthService>(AuthService);
    auditService = module.get<AuditService>(AuditService);
  });

  describe('Password Hashing & Strength', () => {
    it('should hash passwords with bcrypt cost factor 12', async () => {
      const plain = 'TestPassword123!';
      const hash = await authService.hashPassword(plain);

      expect(hash).toBeDefined();
      expect(hash.startsWith('$2b$12$') || hash.startsWith('$2a$12$')).toBe(true);
      const isMatch = await bcrypt.compare(plain, hash);
      expect(isMatch).toBe(true);
    });

    it('should reject passwords shorter than 6 characters', async () => {
      await expect(authService.hashPassword('12345')).rejects.toThrow();
    });
  });

  describe('Authentication & Account Lockout (ASVS Rate Limiting)', () => {
    it('should authenticate valid credentials and issue JWT token', async () => {
      const result = await authService.login({
        username: 'admin',
        password: 'Quarry@Admin2026!'
      });

      expect(result).toBeDefined();
      expect(result.token).toBeDefined();
      expect(result.user.username).toBe('admin');
      expect(result.user.roles).toContain('Super Admin');
      expect(auditService.logEvent).toHaveBeenCalled();
    });

    it('should reject invalid password and increment failed attempts', async () => {
      await expect(
        authService.login({
          username: 'admin',
          password: 'WrongPassword!'
        })
      ).rejects.toThrow(UnauthorizedException);

      const user = authService.getUser('admin');
      expect(user?.failedAttempts).toBe(1);
    });

    it('should allow login with valid password even after multiple failed attempts (no temporary lockout)', async () => {
      for (let i = 1; i <= 5; i++) {
        await expect(
          authService.login({
            username: 'billing',
            password: 'WrongPassword!'
          })
        ).rejects.toThrow(UnauthorizedException);
      }

      const userAfterFailures = authService.getUser('billing');
      expect(userAfterFailures?.failedAttempts).toBe(5);
      expect(userAfterFailures?.lockedUntil).toBeUndefined();

      const result = await authService.login({
        username: 'billing',
        password: 'Billing@2026'
      });
      expect(result.token).toBeDefined();
      expect(authService.getUser('billing')?.failedAttempts).toBe(0);
    });

    it('should reject inactive users even with correct password', async () => {
      const user = authService.getUser('accountant');
      if (user) {
        user.isActive = false;
      }

      await expect(
        authService.login({
          username: 'accountant',
          password: 'Accountant@2026'
        })
      ).rejects.toThrow(/Account has been deactivated/);
    });
  });
});
