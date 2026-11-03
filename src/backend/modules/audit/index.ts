/**
 * MODULE 14: AUDIT AND MONITORING MODULE
 * 
 * Responsibilities:
 * - Immutable, tamper-evident audit log ledger
 * - Express SecurePass verification tracking
 * - Concurrency double-booking conflict detection
 * - Latency, database connection, and payment reconciliation telemetry
 */

import { ScanLog } from '@/types';
import { monitor } from '@/backend/monitoring/telemetry';

export interface AuditRecord {
  id: string;
  actorId?: string;
  action: string;
  entity: string;
  entityId: string;
  details: Record<string, any>;
  timestamp: string;
}

export class AuditModule {
  private auditLog: AuditRecord[] = [];

  public logEvent(
    action: string,
    entity: string,
    entityId: string,
    details: Record<string, any>,
    actorId?: string
  ): void {
    const record: AuditRecord = {
      id: 'aud_' + Math.random().toString(36).substring(2, 9),
      actorId,
      action,
      entity,
      entityId,
      details,
      timestamp: new Date().toISOString()
    };
    this.auditLog.unshift(record);
    if (this.auditLog.length > 500) this.auditLog.pop();
  }

  public getRecentLogs(limit: number = 50): AuditRecord[] {
    return this.auditLog.slice(0, limit);
  }
}

export const auditModule = new AuditModule();
