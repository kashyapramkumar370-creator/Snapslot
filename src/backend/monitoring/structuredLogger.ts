/**
 * SNAPSLOT STRUCTURED AUDIT & TELEMETRY LOGGER (Part 10)
 * 
 * Standard: OWASP ASVS v4.0.3 Chapter 8 & SOC-2 Audit Trail
 * 
 * Strict Redaction Blacklist — NEVER LOG:
 * - Passwords & password hashes
 * - OTPs & verification codes
 * - Full Aadhaar / Govt ID numbers
 * - Raw 256-bit SecurePass tokens
 * - Credit/Debit Card PANs & CVVs
 * - API secret keys & Private JWT tokens
 */

import { randomBytes } from 'crypto';

export interface LogContext {
  correlationId?: string;
  bookingCode?: string;
  partnerId?: string;
  resourceId?: string;
  userId?: string;
  eventType: string;
  resultStatus: 'success' | 'failure' | 'error' | 'warning';
  details?: Record<string, any>;
}

export class StructuredLogger {
  private static instance: StructuredLogger;

  // Sensitive field names that MUST be automatically sanitized
  private readonly REDACTED_KEYS = new Set([
    'password',
    'encrypted_password',
    'otp',
    'pin',
    'secret',
    'api_key',
    'token',
    'raw_token',
    'jwt',
    'aadhaar',
    'aadhaar_number',
    'card_number',
    'cvv',
    'pan_number'
  ]);

  private constructor() {}

  public static getInstance(): StructuredLogger {
    if (!StructuredLogger.instance) {
      StructuredLogger.instance = new StructuredLogger();
    }
    return StructuredLogger.instance;
  }

  public generateCorrelationId(): string {
    return 'corr_' + randomBytes(8).toString('hex');
  }

  /**
   * Deep sanitization filter to recursively redact sensitive fields
   */
  public sanitize(obj: any): any {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(item => this.sanitize(item));

    const clean: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      const lower = key.toLowerCase();
      if (this.REDACTED_KEYS.has(lower) || lower.includes('password') || lower.includes('secret') || lower.includes('otp')) {
        clean[key] = '[REDACTED_BY_SECURITY_POLICY]';
      } else if (typeof value === 'object' && value !== null) {
        clean[key] = this.sanitize(value);
      } else {
        clean[key] = value;
      }
    }
    return clean;
  }

  public info(message: string, ctx: LogContext) {
    this.emit('INFO', message, ctx);
  }

  public warn(message: string, ctx: LogContext) {
    this.emit('WARN', message, ctx);
  }

  public error(message: string, ctx: LogContext) {
    this.emit('ERROR', message, ctx);
  }

  private emit(level: 'INFO' | 'WARN' | 'ERROR', message: string, ctx: LogContext) {
    const logPayload = {
      timestamp: new Date().toISOString(),
      level,
      message,
      correlationId: ctx.correlationId || this.generateCorrelationId(),
      bookingCode: ctx.bookingCode || 'N/A',
      partnerId: ctx.partnerId || 'N/A',
      resourceId: ctx.resourceId || 'N/A',
      userId: ctx.userId || 'N/A',
      eventType: ctx.eventType,
      resultStatus: ctx.resultStatus,
      details: this.sanitize(ctx.details || {})
    };

    // Output formatted JSON line
    const jsonStr = JSON.stringify(logPayload);
    if (level === 'ERROR') {
      console.error(jsonStr);
    } else if (level === 'WARN') {
      console.warn(jsonStr);
    } else {
      console.log(jsonStr);
    }
  }
}

export const logger = StructuredLogger.getInstance();
