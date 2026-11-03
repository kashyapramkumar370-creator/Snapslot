/**
 * SNAPSLOT TRAFFIC PROTECTION, MULTI-DIMENSIONAL RATE LIMITING & CIRCUIT BREAKERS
 * 
 * Standard: OWASP ASVS v4.0.3 Chapter 13 & OWASP API Security Top 10 (API4: Unrestricted Resource Consumption)
 * 
 * Multi-dimensional Rate Limits:
 * 1. OTP Requests:         3 / 15 minutes per phone & IP
 * 2. Login Attempts:       5 / 15 minutes per email & IP (Generic error to prevent account enumeration)
 * 3. Search Requests:      60 / minute per IP
 * 4. Booking Hold Creation: 10 / 10 minutes per User & IP (Prevents bot inventory hoarding)
 * 5. QR Scan Attempts:     30 / minute per Staff Device & Venue
 * 6. Refund Requests:      3 / hour per User
 * 7. Partner API:          120 / minute per Partner Key
 * 8. Public Endpoints:     100 / minute per IP
 * 
 * Circuit Breaker:
 * Protects against cascading downstream failures (Payment Gateway, SMS Provider, Maps).
 */

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

export type RateLimitCategory = 
  | 'otp_request'
  | 'login_attempt'
  | 'search_request'
  | 'booking_hold'
  | 'qr_scan_attempt'
  | 'refund_request'
  | 'partner_api'
  | 'public_endpoint';

export interface RateLimitStatus {
  allowed: boolean;
  remaining: number;
  resetSeconds: number;
  error?: string;
}

export interface CircuitBreakerOptions {
  failureThreshold: number; // e.g. 5 failures
  recoveryTimeoutMs: number; // e.g. 30,000 ms before half-open probe
  fallbackValue?: any;
}

export class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private serviceName: string;
  private options: CircuitBreakerOptions;

  constructor(serviceName: string, options: Partial<CircuitBreakerOptions> = {}) {
    this.serviceName = serviceName;
    this.options = {
      failureThreshold: options.failureThreshold || 5,
      recoveryTimeoutMs: options.recoveryTimeoutMs || 30000,
      fallbackValue: options.fallbackValue
    };
  }

  public async execute<T>(action: () => Promise<T>, fallbackFn?: () => Promise<T>): Promise<T> {
    const now = Date.now();

    if (this.state === 'OPEN') {
      if (now - this.lastFailureTime > this.options.recoveryTimeoutMs) {
        this.state = 'HALF_OPEN';
      } else {
        console.warn(`[CIRCUIT BREAKER OPEN] Service "${this.serviceName}" is tripped. Using graceful fallback.`);
        if (fallbackFn) return await fallbackFn();
        throw new Error(`CircuitBreakerOpenError: Service "${this.serviceName}" unavailable.`);
      }
    }

    try {
      const result = await action();
      if (this.state === 'HALF_OPEN') {
        this.state = 'CLOSED';
        this.failureCount = 0;
      }
      return result;
    } catch (err) {
      this.failureCount += 1;
      this.lastFailureTime = Date.now();

      if (this.failureCount >= this.options.failureThreshold) {
        this.state = 'OPEN';
        console.error(`[CIRCUIT BREAKER TRIPPED] Service "${this.serviceName}" transitioned to OPEN state.`);
      }

      if (fallbackFn) return await fallbackFn();
      throw err;
    }
  }

  public getState() {
    return {
      serviceName: this.serviceName,
      state: this.state,
      failureCount: this.failureCount
    };
  }
}

export class TrafficProtectionService {
  private static instance: TrafficProtectionService;

  private rules: Record<RateLimitCategory, RateLimitRule> = {
    otp_request: { limit: 3, windowSeconds: 15 * 60 },
    login_attempt: { limit: 5, windowSeconds: 15 * 60 },
    search_request: { limit: 60, windowSeconds: 60 },
    booking_hold: { limit: 10, windowSeconds: 10 * 60 },
    qr_scan_attempt: { limit: 30, windowSeconds: 60 },
    refund_request: { limit: 3, windowSeconds: 60 * 60 },
    partner_api: { limit: 120, windowSeconds: 60 },
    public_endpoint: { limit: 100, windowSeconds: 60 }
  };

  private trackingStore = new Map<string, { count: number; resetTime: number }>();

  // Circuit breakers for external microservices
  public paymentGatewayBreaker = new CircuitBreaker('Razorpay_Gateway', { failureThreshold: 3, recoveryTimeoutMs: 15000 });
  public notificationBreaker = new CircuitBreaker('WhatsApp_SMS_Gateway', { failureThreshold: 4, recoveryTimeoutMs: 20000 });
  public mapsBreaker = new CircuitBreaker('Google_Maps_Distance', { failureThreshold: 5, recoveryTimeoutMs: 30000 });

  private constructor() {}

  public static getInstance(): TrafficProtectionService {
    if (!TrafficProtectionService.instance) {
      TrafficProtectionService.instance = new TrafficProtectionService();
    }
    return TrafficProtectionService.instance;
  }

  public checkLimit(category: RateLimitCategory, identifier: string): RateLimitStatus {
    const rule = this.rules[category];
    const key = `${category}:${identifier}`;
    const now = Date.now();
    const entry = this.trackingStore.get(key);

    if (!entry || now > entry.resetTime) {
      this.trackingStore.set(key, {
        count: 1,
        resetTime: now + rule.windowSeconds * 1000
      });
      return { allowed: true, remaining: rule.limit - 1, resetSeconds: rule.windowSeconds };
    }

    if (entry.count >= rule.limit) {
      const resetSeconds = Math.ceil((entry.resetTime - now) / 1000);
      return {
        allowed: false,
        remaining: 0,
        resetSeconds,
        error: `Rate limit exceeded for ${category}. Please try again in ${resetSeconds} seconds.`
      };
    }

    entry.count += 1;
    return {
      allowed: true,
      remaining: rule.limit - entry.count,
      resetSeconds: Math.ceil((entry.resetTime - now) / 1000)
    };
  }

  /**
   * Safe login message avoiding account enumeration
   */
  public getSafeLoginErrorMessage(): string {
    return 'Invalid email or password. Please verify your credentials.';
  }
}

export const trafficProtection = TrafficProtectionService.getInstance();
