/**
 * SNAPSLOT BACKEND MONOLITH — PRIMARY DATABASE AUTHORITY
 * 
 * ARCHITECTURE ENFORCEMENT:
 * The primary database (PostgreSQL) is the FINAL AND ABSOLUTE AUTHORITY for:
 * 1. Room availability & Inventory
 * 2. Temporary concurrency holds
 * 3. Confirmed bookings
 * 4. Payment status
 * 5. QR SecurePass validity & dismissal
 * 6. Check-in and check-out timestamps
 * 
 * RULE: Neither frontend state, local storage, nor browser cache
 * may independently confirm a booking or authorize a guest check-in.
 */

import { Booking, BookingHold, Hotel, Room, Profile, Payment, Refund, SupportTicket, ScanLog } from '@/types';

export interface DatabaseTransactionContext {
  id: string;
  startedAt: string;
  rollback: () => void;
  commit: () => void;
}

function supabaseServerConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ''), key, isSecretKey: key.startsWith('sb_secret_') } : null;
}

export class PrimaryDatabase {
  private static instance: PrimaryDatabase;

  private constructor() {}

  public static getInstance(): PrimaryDatabase {
    if (!PrimaryDatabase.instance) {
      PrimaryDatabase.instance = new PrimaryDatabase();
    }
    return PrimaryDatabase.instance;
  }

  /**
   * RPC transactions execute inside PostgreSQL. This compatibility method is
   * deliberately not presented as an ACID transaction; callers must use a
   * database function for each atomic workflow.
   */
  public async beginTransaction(): Promise<DatabaseTransactionContext> {
    throw new Error('Client-side transaction contexts are unsupported. Use db.rpc() with an atomic PostgreSQL function.');
  }

  /** Call one PostgreSQL function through Supabase PostgREST using server-only credentials. */
  public async rpc<T>(functionName: string, args: Record<string, unknown>): Promise<T> {
    const config = supabaseServerConfig();
    if (!config) throw new Error('Supabase server credentials are not configured.');
    if (!/^[a-z][a-z0-9_]{0,62}$/i.test(functionName)) throw new Error('Invalid database function name.');

    const headers: Record<string, string> = {
      apikey: config.key,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };
    // Legacy service-role keys are JWTs; new sb_secret keys are opaque and must
    // only be sent in apikey, never as a bearer token.
    if (!config.isSecretKey) headers.Authorization = `Bearer ${config.key}`;

    const response = await fetch(`${config.url}/rest/v1/rpc/${functionName}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      // Supabase errors may include SQL and constraint details; never forward
      // those to clients or logs.
      throw new Error(`Database RPC ${functionName} failed with status ${response.status}.`);
    }
    return await response.json() as T;
  }

  /** Fail-closed venue membership check for API handlers using verified Auth IDs. */
  public async canUserAccessVenue(userId: string, venueId: string, allowStaff = true): Promise<boolean> {
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(userId) || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(venueId)) return false;
    try {
      return await this.rpc<boolean>('can_user_access_venue', {
        p_user_id: userId,
        p_venue_id: venueId,
        p_allow_staff: allowStaff
      });
    } catch {
      return false;
    }
  }

  public async getUserRoles(userId: string): Promise<string[]> {
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(userId)) return [];
    try {
      const roles = await this.rpc<string[]>('get_user_roles_for_api', { p_user_id: userId });
      return Array.isArray(roles) ? roles.filter(role => ['customer', 'partner_host', 'partner_staff', 'admin'].includes(role)) : [];
    } catch {
      return [];
    }
  }

  /**
   * Health check for PostgreSQL connection pool
   */
  public async healthCheck(): Promise<{ status: 'healthy' | 'degraded'; latencyMs: number; poolSize: number }> {
    const config = supabaseServerConfig();
    if (!config) return { status: 'degraded', latencyMs: 0, poolSize: 0 };

    const start = performance.now();
    try {
      const response = await fetch(`${config.url}/rest/v1/user_app_state?select=user_id&limit=1`, {
        method: 'GET',
        // New sb_secret keys are opaque API keys, not JWTs: send them via apikey only.
        headers: { apikey: config.key },
        signal: AbortSignal.timeout(5000)
      });
      return {
        status: response.ok ? 'healthy' : 'degraded',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        poolSize: 0
      };
    } catch {
      return { status: 'degraded', latencyMs: Math.max(1, Math.round(performance.now() - start)), poolSize: 0 };
    }
  }
}

export const db = PrimaryDatabase.getInstance();
