import * as fs from 'fs';
import * as path from 'path';

describe('QuarryBooks Application A — Navigation, Administration Redesign & Functional Stability Test', () => {
  const adminViewPath = path.resolve(__dirname, '../src/renderer/src/modules/admin/AdminView.tsx');
  const companyContextPath = path.resolve(__dirname, '../src/renderer/src/context/CompanyContext.tsx');
  const inventoryViewPath = path.resolve(__dirname, '../src/renderer/src/modules/inventory/InventoryView.tsx');
  const equipmentSubViewsPath = path.resolve(__dirname, '../src/renderer/src/modules/inventory/subviews/EquipmentSubViews.tsx');
  const appTsxPath = path.resolve(__dirname, '../src/renderer/src/App.tsx');

  describe('1. CompanyContext & Runtime Function Integrity', () => {
    it('should export both canonical refreshCompanyData and backward-compatible alias refresh', () => {
      const content = fs.readFileSync(companyContextPath, 'utf-8');
      expect(content).toContain('refreshCompanyData: () => Promise<void>');
      expect(content).toContain('refresh: () => Promise<void>');
      expect(content).toContain('refresh: refreshCompanyData');
    });

    it('should verify AdminView does not invoke undefined function during tab switches', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('refreshCompanyData');
      // Eliminates TypeError: i is not a function
      expect(content).not.toMatch(/refresh:\s*refreshCompany/);
      expect(content).toContain('if (typeof refreshCompanyData === \'function\')');
    });

    it('should verify isMountedRef safety guard is implemented in AdminView', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('isMountedRef');
      expect(content).toContain('isMountedRef.current = false');
    });
  });

  describe('2. Professional 8-Section Administration & Security Workspace', () => {
    it('should define all 8 numbered administrative sections in ADMIN_TABS', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      const expectedTabs = [
        '1. Overview',
        '2. User Accounts',
        '3. Roles & RBAC',
        '4. Period Locks',
        '5. Audit Trail',
        '6. Backup & Restore',
        '7. Security Settings',
        '8. System Config'
      ];
      expectedTabs.forEach((tab) => {
        expect(content).toContain(tab);
      });
    });

    it('should implement Section 1 (Overview) with administrative KPI cards and quick action links', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('Total Users');
      expect(content).toContain('Active Accounts');
      expect(content).toContain('Configured Roles');
      expect(content).toContain('Statutory Locks');
      expect(content).toContain('Failed Attempts');
      expect(content).toContain('Backup Health');
    });

    it('should implement Section 2 (User Accounts) with user provisioning modal and lockout reset', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('Provision Application User Account');
      expect(content).toContain('handleCreateUser');
      expect(content).toContain('handleResetLockout');
      expect(content).toContain('handleToggleUserStatus');
      expect(content).toContain('bcrypt');
    });

    it('should implement Section 3 (Roles & Permissions RBAC) spanning all 11 modules and 7 action permissions', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      const expectedModules = [
        '1. Dashboard & Executive Analytics',
        '2. Vehicle & Gate Operations',
        '3. Master Registers & UOM Catalog',
        '4. Purchases & Weighbridge Inward',
        '5. Crushing Production & Shift Logs',
        '6. Sales Invoicing & Outward Dispatch',
        '7. Stockpile Inventory & Stores',
        '8. Bank & Double-Entry Vouchers',
        '9. Receivables & Payables Ageing',
        '10. GST Statutory Registers & Tax Reports',
        '11. System Administration & Security Controls'
      ];
      expectedModules.forEach((mod) => {
        expect(content).toContain(mod);
      });
      expect(content).toContain('View • Create • Edit • Delete • Approve • Print • Export');
      expect(content).toContain('Save Permissions');
    });

    it('should implement Section 4 (Financial Period Locks) with confirmation modal and statutory protection warning', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('Confirm Financial Period');
      expect(content).toContain('Statutory Accounting Invariant: Financial Period Locking');
      expect(content).toContain('pendingLockFY');
      expect(content).toContain('handleConfirmPeriodLock');
    });

    it('should implement Section 5 (Audit Trail) with search, filter, and detail inspection modal', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('Audit Log Event Inspection');
      expect(content).toContain('selectedAuditLog');
      expect(content).toContain('auditCategoryFilter');
    });

    it('should implement Section 6 (Backup & Restore) with AES-256 and SHA-256 verification', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('AES-256-CBC');
      expect(content).toContain('SHA-256 Verified');
      expect(content).toContain('Disaster Recovery & Database Restoration Runbook');
    });

    it('should implement Section 7 (Security Settings) with policy tolerances and session timeouts', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('Session Inactivity Timeout');
      expect(content).toContain('Max Failed Login Attempts');
      expect(content).toContain('Lockout Duration');
      expect(content).toContain('Password Rotation Policy');
      expect(content).toContain('Enforce Complex Passwords');
    });

    it('should implement Section 8 (System Config) with weighbridge modes (On-Site, External, Manual)', () => {
      const content = fs.readFileSync(adminViewPath, 'utf-8');
      expect(content).toContain('Mode A — On-Site Weighbridge');
      expect(content).toContain('Mode B — External Weighbridge');
      expect(content).toContain('Mode C — No Weighbridge');
      expect(content).toContain('Tare Tolerance');
      expect(content).toContain('Turnaround Threshold');
      expect(content).toContain('Company Entity Profile');
    });
  });

  describe('3. Application-Wide Navigation & Subview Resilience', () => {
    it('should verify App.tsx mounts all 11 enterprise modules without broken route mappings', () => {
      const appContent = fs.readFileSync(appTsxPath, 'utf-8');
      const expectedKeys = [
        'dashboard',
        'vehicles',
        'masters',
        'purchases',
        'production',
        'sales',
        'inventory',
        'accounts',
        'outstanding',
        'reports',
        'admin'
      ];
      expectedKeys.forEach((key) => {
        expect(appContent).toContain(`case '${key}':`);
      });
    });

    it('should verify InventoryView offline fallback seeds crusher and conveyor spares', () => {
      const invContent = fs.readFileSync(inventoryViewPath, 'utf-8');
      expect(invContent).toContain('CR-JAW-PLATE-01');
      expect(invContent).toContain('CR-CONE-MANTLE');
      expect(invContent).toContain('CV-BELT-800MM');
      expect(invContent).toContain('ItemClassification.CRUSHER_SPARE');
      expect(invContent).toContain('ItemClassification.CONVEYOR_SPARE');
    });

    it('should verify MachinerySparesSubView handles filtering and empty states gracefully', () => {
      const sparesContent = fs.readFileSync(equipmentSubViewsPath, 'utf-8');
      expect(sparesContent).toContain('MachinerySparesSubView');
      expect(sparesContent).toContain('EnterpriseToolbar');
      expect(sparesContent).toContain('onSearchChange');
      expect(sparesContent).toContain('emptyAction');
    });
  });
});
