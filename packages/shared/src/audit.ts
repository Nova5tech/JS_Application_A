export enum AuditAction {
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILURE = 'LOGIN_FAILURE',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  APPROVE = 'APPROVE',
  PERIOD_LOCK = 'PERIOD_LOCK',
  BACKUP_TRIGGERED = 'BACKUP_TRIGGERED',
  RESTORE_EXECUTED = 'RESTORE_EXECUTED'
}

export interface AuditEventDto {
  id: string;
  userId?: string;
  username?: string;
  action: AuditAction;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  timestamp: string;
}
