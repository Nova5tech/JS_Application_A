import { Injectable, Logger } from '@nestjs/common';
import { AuditAction, AuditEventDto } from '@quarrybooks/shared';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private auditEvents: AuditEventDto[] = [];

  async logEvent(params: {
    userId?: string;
    username?: string;
    action: AuditAction;
    entityType?: string;
    entityId?: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
  }): Promise<AuditEventDto> {
    const event: AuditEventDto = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2),
      userId: params.userId,
      username: params.username,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details,
      ipAddress: params.ipAddress,
      timestamp: new Date().toISOString()
    };

    // Store in-memory buffer (and write to PostgreSQL audit_events in production)
    this.auditEvents.push(event);

    this.logger.log(
      `[AUDIT] Action: ${event.action} | User: ${event.username || 'System'} | Entity: ${
        event.entityType || 'N/A'
      }:${event.entityId || 'N/A'} | IP: ${event.ipAddress || 'unknown'}`
    );

    return event;
  }

  async getRecentEvents(limit = 50): Promise<AuditEventDto[]> {
    return this.auditEvents.slice(-limit).reverse();
  }
}
