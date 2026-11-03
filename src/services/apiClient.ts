/**
 * SNAPSLOT CLIENT-SIDE API CLIENT
 * 
 * Standardized HTTP client connecting the React frontend to the backend REST APIs.
 * Supports automatic authorization bearer token injection, uniform error handling,
 * and resilient fallback.
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  message?: string;
}

class ApiClient {
  private baseUrl: string = '/api/v1';

  private getToken(): string | null {
    try {
      const stored = localStorage.getItem('snapslot_token');
      if (stored) return stored;
      const raw = localStorage.getItem('snapslot_state_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.currentUser?.id) return `token_${parsed.currentUser.id}`;
      }
    } catch {}
    return null;
  }

  private async request<T = any>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
    const token = this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> || {})
    };

    try {
      const res = await fetch(url, {
        ...options,
        headers
      });

      const json = await res.json();
      return json as ApiResponse<T>;
    } catch (err: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: err.message || 'Unable to connect to SnapSlot API server.'
        }
      };
    }
  }

  // ── Auth Endpoints ──
  public auth = {
    login: (email: string, role: string = 'customer') => 
      this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, role }) }),

    register: (data: { email: string; phone: string; full_name: string; role?: string }) =>
      this.request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

    me: () =>
      this.request('/auth/me', { method: 'GET' })
  };

  // ── Properties & Search ──
  public properties = {
    list: (params: { city?: string; area?: string; status?: string } = {}) => {
      const qs = new URLSearchParams(params as any).toString();
      return this.request(`/properties${qs ? `?${qs}` : ''}`, { method: 'GET' });
    },

    get: (id: string) =>
      this.request(`/properties/${id}`, { method: 'GET' }),

    cities: () =>
      this.request('/cities', { method: 'GET' }),

    categories: () =>
      this.request('/categories', { method: 'GET' })
  };

  // ── Bookings ──
  public bookings = {
    createHold: (params: { roomId: string; checkInDate: string; checkInTime: string; durationHours: number; userId?: string }) =>
      this.request('/bookings/holds', { method: 'POST', body: JSON.stringify(params) }),

    confirm: (params: {
      holdId: string;
      guestName: string;
      guestPhone: string;
      guestEmail?: string;
      adultsCount?: number;
      childrenCount?: number;
      specialRequest?: string;
      couponCode?: string;
      paymentId: string;
    }) =>
      this.request('/bookings', { method: 'POST', body: JSON.stringify(params) }),

    get: (id: string) =>
      this.request(`/bookings/${id}`, { method: 'GET' }),

    cancel: (id: string, reason: string) =>
      this.request(`/bookings/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) })
  };

  // ── SecurePass QR (Hotel Check-In) ──
  public securepass = {
    verify: (codeOrPin: string, venueId?: string) =>
      this.request('/securepass/verify', { method: 'POST', body: JSON.stringify({ codeOrPin, venueId }) }),

    checkout: (bookingId: string) =>
      this.request('/securepass/check-out', { method: 'POST', body: JSON.stringify({ bookingId }) })
  };

  // ── Partner ──
  public partners = {
    getEarnings: () =>
      this.request('/partners/earnings', { method: 'GET' }),

    registerProperty: (data: any) =>
      this.request('/partners/properties', { method: 'POST', body: JSON.stringify(data) })
  };

  // ── Admin ──
  public admin = {
    overview: () =>
      this.request('/admin/overview', { method: 'GET' }),

    approveProperty: (id: string) =>
      this.request(`/admin/properties/${id}/approve`, { method: 'POST' }),

    rejectProperty: (id: string) =>
      this.request(`/admin/properties/${id}/reject`, { method: 'POST' }),

    suspendProperty: (id: string) =>
      this.request(`/admin/properties/${id}/suspend`, { method: 'POST' })
  };

  // ── System Health & State ──
  public system = {
    health: () =>
      this.request<any>('/api/health', { method: 'GET' }),

    ready: () =>
      this.request<any>('/api/ready', { method: 'GET' }),

    docs: () =>
      this.request<any>('/api/docs', { method: 'GET' }),

    state: () =>
      this.request<any>('/api/v1/system/state', { method: 'GET' })
  };
}

export const apiClient = new ApiClient();
