import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import {
  UserProfileDto,
  AuthResponseDto,
  RoleName,
  RoleConfigDto,
  AuditAction,
  DEFAULT_ROLE_PERMISSIONS
} from '@quarrybooks/shared';
import {
  LoginRequestDto,
  CreateUserDto,
  UpdateRolePermissionsDto,
  CreateRoleDto
} from './dto/login.dto';
import { AuditService } from '../audit/audit.service';

export interface InternalUser {
  id: string;
  username: string;
  passwordHash: string;
  fullName: string;
  roles: string[];
  permissions: string[];
  isActive: boolean;
  failedAttempts: number;
  lockedUntil?: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly jwtSecret: string;
  private readonly jwtExpiresIn = '8h';
  private readonly bcryptSaltRounds = 12;

  // In-memory user & configurable role registries
  private users: Map<string, InternalUser> = new Map();
  private roleConfigs: Map<string, RoleConfigDto> = new Map();

  constructor(private readonly auditService: AuditService) {
    this.jwtSecret =
      process.env.JWT_SECRET || 'super_secret_dev_key_must_be_changed_in_prod_min_32_chars';
    this.seedDefaultRoles();
    this.seedDefaultUsers();
  }

  private seedDefaultRoles() {
    const roleDescriptions: Record<string, string> = {
      [RoleName.SUPER_ADMIN]: 'Unrestricted system governance, user provisioning, RBAC & statutory period locks',
      [RoleName.ACCOUNTANT]: 'Full financial accounting, vouchers, GST reports, and ledger postings',
      [RoleName.BILLING_OPERATOR]: 'Weighbridge ticketing, gate passes, and customer GST invoicing',
      [RoleName.STORE_KEEPER]: 'Crushing production, stockpile inventory, spares, and inward/outward stores',
      [RoleName.AUDITOR]: 'Strict view-only statutory audit access across all ledgers, registers, and logs'
    };

    Object.entries(DEFAULT_ROLE_PERMISSIONS).forEach(([name, perms]) => {
      this.roleConfigs.set(name, {
        name,
        description: roleDescriptions[name] || `${name} role`,
        isSystem: true,
        permissions: [...perms]
      });
    });
  }

  private resolvePermissionsForRoles(roles: string[]): string[] {
    const merged = new Set<string>();
    roles.forEach((role) => {
      const cfg = this.roleConfigs.get(role);
      const perms = cfg ? cfg.permissions : DEFAULT_ROLE_PERMISSIONS[role] || [];
      perms.forEach((p) => merged.add(p));
    });
    return Array.from(merged);
  }

  private seedDefaultUsers() {
    // Synchronously seed verified bcrypt cost factor 12 hashes (unique password per role)
    const superAdmin: InternalUser = {
      id: '10000000-0000-0000-0000-000000000001',
      username: 'admin',
      passwordHash: '$2b$12$B8s69zZNVmzD1gu3gM4z.uAnMm/bgEnjnSuzN8Q9vSD1KIa9hhnCu',
      fullName: 'Super Administrator',
      roles: [RoleName.SUPER_ADMIN],
      permissions: this.resolvePermissionsForRoles([RoleName.SUPER_ADMIN]),
      isActive: true,
      failedAttempts: 0
    };

    const accountant: InternalUser = {
      id: '10000000-0000-0000-0000-000000000002',
      username: 'accountant',
      passwordHash: '$2b$12$G47ckdGYiyC58Amg8NmhJ.IpPxTFoYj2pbykoKUjw6vriLGSUEBe2',
      fullName: 'Plant Head Accountant',
      roles: [RoleName.ACCOUNTANT],
      permissions: this.resolvePermissionsForRoles([RoleName.ACCOUNTANT]),
      isActive: true,
      failedAttempts: 0
    };

    const billingOperator: InternalUser = {
      id: '10000000-0000-0000-0000-000000000003',
      username: 'billing',
      passwordHash: '$2b$12$sj18qCaUU36y3ZSrI8PyyekN36vD4Ilzy.Y3G9VAsJtrPfnJsEn7K',
      fullName: 'Weighbridge Billing Clerk',
      roles: [RoleName.BILLING_OPERATOR],
      permissions: this.resolvePermissionsForRoles([RoleName.BILLING_OPERATOR]),
      isActive: true,
      failedAttempts: 0
    };

    const storeKeeper: InternalUser = {
      id: '10000000-0000-0000-0000-000000000004',
      username: 'storekeeper',
      passwordHash: bcrypt.hashSync('Store@2026', this.bcryptSaltRounds),
      fullName: 'Yard & Store Inventory Keeper',
      roles: [RoleName.STORE_KEEPER],
      permissions: this.resolvePermissionsForRoles([RoleName.STORE_KEEPER]),
      isActive: true,
      failedAttempts: 0
    };

    const auditor: InternalUser = {
      id: '10000000-0000-0000-0000-000000000005',
      username: 'auditor',
      passwordHash: bcrypt.hashSync('Auditor@2026', this.bcryptSaltRounds),
      fullName: 'Statutory Internal Auditor (View-Only)',
      roles: [RoleName.AUDITOR],
      permissions: this.resolvePermissionsForRoles([RoleName.AUDITOR]),
      isActive: true,
      failedAttempts: 0
    };

    this.users.set(superAdmin.username.toLowerCase(), superAdmin);
    this.users.set(accountant.username.toLowerCase(), accountant);
    this.users.set(billingOperator.username.toLowerCase(), billingOperator);
    this.users.set(storeKeeper.username.toLowerCase(), storeKeeper);
    this.users.set(auditor.username.toLowerCase(), auditor);

    this.logger.log('AuthService initialized with 5 RBAC role accounts (unique bcrypt cost-12 passwords)');
  }

  async hashPassword(password: string): Promise<string> {
    if (!password || password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }
    return bcrypt.hash(password, this.bcryptSaltRounds);
  }

  async login(loginDto: LoginRequestDto, ipAddress?: string): Promise<AuthResponseDto> {
    const usernameKey = loginDto.username.trim().toLowerCase();
    const user = this.users.get(usernameKey);

    if (!user) {
      await this.auditService.logEvent({
        action: AuditAction.LOGIN_FAILURE,
        details: { username: loginDto.username, reason: 'User not found' },
        ipAddress
      });
      throw new UnauthorizedException('Invalid username or password');
    }

    if (!user.isActive) {
      await this.auditService.logEvent({
        userId: user.id,
        username: user.username,
        action: AuditAction.LOGIN_FAILURE,
        details: { reason: 'User account is deactivated' },
        ipAddress
      });
      throw new UnauthorizedException('Account has been deactivated. Contact Super Administrator');
    }

    // Verify password with bcrypt
    const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);

    if (!isPasswordValid) {
      user.failedAttempts += 1;

      await this.auditService.logEvent({
        userId: user.id,
        username: user.username,
        action: AuditAction.LOGIN_FAILURE,
        details: { failedAttempts: user.failedAttempts },
        ipAddress
      });

      throw new UnauthorizedException('Invalid username or password');
    }

    // Reset failed attempts on success
    user.failedAttempts = 0;
    user.lockedUntil = undefined;

    const userProfile: UserProfileDto = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      roles: user.roles,
      permissions: this.resolvePermissionsForRoles(user.roles),
      isActive: user.isActive
    };

    // Issue JWT Token
    const token = jwt.sign(userProfile, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn
    });

    await this.auditService.logEvent({
      userId: user.id,
      username: user.username,
      action: AuditAction.LOGIN_SUCCESS,
      ipAddress
    });

    return {
      token,
      expiresIn: 28800, // 8 hours in seconds
      user: userProfile
    };
  }

  async validateUserById(id: string): Promise<UserProfileDto | null> {
    for (const user of this.users.values()) {
      if (user.id === id) {
        return {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          roles: user.roles,
          permissions: this.resolvePermissionsForRoles(user.roles),
          isActive: user.isActive
        };
      }
    }
    return null;
  }

  getAllUsers(): Omit<InternalUser, 'passwordHash'>[] {
    return Array.from(this.users.values()).map(u => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      roles: u.roles,
      permissions: this.resolvePermissionsForRoles(u.roles),
      isActive: u.isActive,
      failedAttempts: u.failedAttempts,
      lockedUntil: u.lockedUntil
    }));
  }

  async createUser(dto: CreateUserDto, actorId?: string): Promise<Omit<InternalUser, 'passwordHash'>> {
    const usernameKey = dto.username.trim().toLowerCase();
    if (this.users.has(usernameKey)) {
      throw new ConflictException(`Username '${usernameKey}' already exists`);
    }
    if (!this.roleConfigs.has(dto.role)) {
      throw new BadRequestException(`Unknown role '${dto.role}'`);
    }

    const passwordHash = await this.hashPassword(dto.password);
    const newUser: InternalUser = {
      id: crypto.randomUUID ? crypto.randomUUID() : `usr-${Date.now()}`,
      username: usernameKey,
      passwordHash,
      fullName: dto.fullName.trim(),
      roles: [dto.role],
      permissions: this.resolvePermissionsForRoles([dto.role]),
      isActive: true,
      failedAttempts: 0
    };

    this.users.set(usernameKey, newUser);

    await this.auditService.logEvent({
      userId: actorId,
      action: AuditAction.CREATE,
      entityType: 'User',
      entityId: newUser.id,
      details: { username: newUser.username, role: dto.role }
    });

    const { passwordHash: _ignored, ...safeUser } = newUser;
    return safeUser;
  }

  async updateUserStatus(userId: string, isActive: boolean, actorId?: string): Promise<Omit<InternalUser, 'passwordHash'>> {
    const user = Array.from(this.users.values()).find((u) => u.id === userId);
    if (!user) throw new NotFoundException('User not found');
    if (user.username === 'admin' && !isActive) {
      throw new BadRequestException('Cannot deactivate primary Super Administrator account');
    }

    user.isActive = isActive;
    await this.auditService.logEvent({
      userId: actorId,
      action: AuditAction.UPDATE,
      entityType: 'User',
      entityId: user.id,
      details: { username: user.username, isActive }
    });

    const { passwordHash: _ignored, ...safeUser } = user;
    return safeUser;
  }

  async resetUserLockout(userId: string, actorId?: string): Promise<Omit<InternalUser, 'passwordHash'>> {
    const user = Array.from(this.users.values()).find((u) => u.id === userId);
    if (!user) throw new NotFoundException('User not found');

    user.failedAttempts = 0;
    user.lockedUntil = undefined;
    await this.auditService.logEvent({
      userId: actorId,
      action: AuditAction.UPDATE,
      entityType: 'UserLockout',
      entityId: user.id,
      details: { username: user.username, action: 'reset_lockout' }
    });

    const { passwordHash: _ignored, ...safeUser } = user;
    return safeUser;
  }

  async resetUserPassword(userId: string, newPassword: string, actorId?: string): Promise<{ message: string }> {
    const user = Array.from(this.users.values()).find((u) => u.id === userId);
    if (!user) throw new NotFoundException('User not found');

    user.passwordHash = await this.hashPassword(newPassword);
    user.failedAttempts = 0;
    user.lockedUntil = undefined;

    await this.auditService.logEvent({
      userId: actorId,
      action: AuditAction.UPDATE,
      entityType: 'UserPassword',
      entityId: user.id,
      details: { username: user.username }
    });

    return { message: `Password updated for user '${user.username}'` };
  }

  getRoles(): RoleConfigDto[] {
    return Array.from(this.roleConfigs.values());
  }

  async updateRolePermissions(
    roleName: string,
    dto: UpdateRolePermissionsDto,
    actorId?: string
  ): Promise<RoleConfigDto> {
    const existing = this.roleConfigs.get(roleName);
    if (!existing) {
      throw new NotFoundException(`Role '${roleName}' not found`);
    }
    if (roleName === RoleName.SUPER_ADMIN) {
      throw new BadRequestException('Super Admin permissions cannot be restricted');
    }

    const updated: RoleConfigDto = {
      ...existing,
      description: dto.description ?? existing.description,
      permissions: Array.from(new Set(dto.permissions))
    };
    this.roleConfigs.set(roleName, updated);

    // Sync cached permissions on existing users with this role
    for (const u of this.users.values()) {
      if (u.roles.includes(roleName)) {
        u.permissions = this.resolvePermissionsForRoles(u.roles);
      }
    }

    await this.auditService.logEvent({
      userId: actorId,
      action: AuditAction.UPDATE,
      entityType: 'RoleConfig',
      entityId: roleName,
      details: { permissionCount: updated.permissions.length }
    });

    return updated;
  }

  async createCustomRole(dto: CreateRoleDto, actorId?: string): Promise<RoleConfigDto> {
    const cleanName = dto.name.trim();
    if (this.roleConfigs.has(cleanName)) {
      throw new ConflictException(`Role '${cleanName}' already exists`);
    }

    const role: RoleConfigDto = {
      name: cleanName,
      description: dto.description?.trim() || `${cleanName} custom role`,
      isSystem: false,
      permissions: Array.from(new Set(dto.permissions))
    };
    this.roleConfigs.set(cleanName, role);

    await this.auditService.logEvent({
      userId: actorId,
      action: AuditAction.CREATE,
      entityType: 'RoleConfig',
      entityId: cleanName,
      details: { permissionCount: role.permissions.length }
    });

    return role;
  }

  // Helper for testing
  getUser(username: string): InternalUser | undefined {
    return this.users.get(username.toLowerCase());
  }

  // Register user for testing
  addUser(user: InternalUser): void {
    this.users.set(user.username.toLowerCase(), user);
  }
}
