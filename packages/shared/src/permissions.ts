export enum ActionType {
  VIEW = 'view',
  ADD = 'add',
  EDIT = 'edit',
  DELETE = 'delete',
  APPROVE = 'approve',
  PRINT = 'print',
  EXPORT = 'export'
}

export enum ResourceDomain {
  DASHBOARD = 'dashboard',
  VEHICLES = 'vehicles',
  COMPANY = 'company',
  MASTERS = 'masters',
  PURCHASES = 'purchases',
  PRODUCTION = 'production',
  SALES = 'sales',
  DISPATCH = 'dispatch',
  INVENTORY = 'inventory',
  STORES = 'stores',
  ACCOUNTS = 'accounts',
  OUTSTANDING = 'outstanding',
  REPORTS = 'reports',
  ADMIN = 'admin'
}

export type PermissionCode = `${ResourceDomain}:${ActionType}`;

export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  'Super Admin': [
    'dashboard:view', 'dashboard:export',
    'vehicles:view', 'vehicles:add', 'vehicles:edit', 'vehicles:delete', 'vehicles:approve', 'vehicles:print', 'vehicles:export',
    'company:view', 'company:add', 'company:edit', 'company:delete',
    'masters:view', 'masters:add', 'masters:edit', 'masters:delete', 'masters:export',
    'purchases:view', 'purchases:add', 'purchases:edit', 'purchases:delete', 'purchases:print', 'purchases:export',
    'production:view', 'production:add', 'production:edit', 'production:delete', 'production:approve', 'production:print', 'production:export',
    'sales:view', 'sales:add', 'sales:edit', 'sales:delete', 'sales:approve', 'sales:print', 'sales:export',
    'dispatch:view', 'dispatch:add', 'dispatch:edit', 'dispatch:delete', 'dispatch:print', 'dispatch:export',
    'inventory:view', 'inventory:add', 'inventory:edit', 'inventory:delete', 'inventory:approve', 'inventory:print', 'inventory:export',
    'stores:view', 'stores:add', 'stores:edit', 'stores:delete', 'stores:print', 'stores:export',
    'accounts:view', 'accounts:add', 'accounts:edit', 'accounts:delete', 'accounts:print', 'accounts:export',
    'outstanding:view', 'outstanding:export',
    'reports:view', 'reports:print', 'reports:export',
    'admin:view', 'admin:add', 'admin:edit', 'admin:delete', 'admin:approve'
  ],
  'Accountant': [
    'dashboard:view', 'dashboard:export',
    'vehicles:view', 'vehicles:add', 'vehicles:edit', 'vehicles:approve', 'vehicles:print', 'vehicles:export',
    'company:view',
    'masters:view', 'masters:add', 'masters:edit', 'masters:export',
    'purchases:view', 'purchases:add', 'purchases:edit', 'purchases:print', 'purchases:export',
    'production:view', 'production:print', 'production:export',
    'sales:view', 'sales:add', 'sales:edit', 'sales:print', 'sales:export',
    'dispatch:view', 'dispatch:print', 'dispatch:export',
    'inventory:view', 'inventory:print', 'inventory:export',
    'stores:view', 'stores:print', 'stores:export',
    'accounts:view', 'accounts:add', 'accounts:edit', 'accounts:print', 'accounts:export',
    'outstanding:view', 'outstanding:export',
    'reports:view', 'reports:print', 'reports:export'
  ],
  'Billing Operator': [
    'dashboard:view',
    'vehicles:view', 'vehicles:add', 'vehicles:edit', 'vehicles:print',
    'masters:view',
    'sales:view', 'sales:add', 'sales:print',
    'dispatch:view', 'dispatch:add', 'dispatch:print',
    'outstanding:view',
    'reports:view', 'reports:print'
  ],
  'Store / Inventory Keeper': [
    'dashboard:view',
    'vehicles:view', 'vehicles:add', 'vehicles:print',
    'masters:view',
    'purchases:view', 'purchases:add',
    'production:view', 'production:add', 'production:print',
    'dispatch:view', 'dispatch:add', 'dispatch:print',
    'inventory:view', 'inventory:add', 'inventory:print', 'inventory:export',
    'stores:view', 'stores:add', 'stores:edit', 'stores:print',
    'reports:view', 'reports:print'
  ],
  'Auditor': [
    'dashboard:view', 'dashboard:export',
    'vehicles:view', 'vehicles:export',
    'company:view',
    'masters:view', 'masters:export',
    'purchases:view', 'purchases:export',
    'production:view', 'production:export',
    'sales:view', 'sales:export',
    'dispatch:view', 'dispatch:export',
    'inventory:view', 'inventory:export',
    'stores:view', 'stores:export',
    'accounts:view', 'accounts:export',
    'outstanding:view', 'outstanding:export',
    'reports:view', 'reports:print', 'reports:export',
    'admin:view'
  ]
};
