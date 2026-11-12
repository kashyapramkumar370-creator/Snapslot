/**
 * SNAPSLOT RESEND FREE-TIER EMAIL CLIENT
 * 
 * Free-Tier Limits:
 * - 3,000 emails/month
 * - 100 emails/day limit
 * - 1 domain or resend.dev test domain (zero cost)
 * 
 * Capabilities:
 * - OTP & Registration verification emails
 * - Booking confirmation with SecurePass PIN & Hotel Voucher
 * - Payment receipt dispatch
 * - Cancellation & refund notification
 * - Safe fallback to structured logger if API key not set or limit exceeded
 */

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  tags?: Array<{ name: string; value: string }>;
}

export interface EmailDispatchResult {
  success: boolean;
  messageId?: string;
  simulated?: boolean;
  error?: string;
  provider: 'resend-free' | 'console-fallback';
}

export class ResendEmailClient {
  private static instance: ResendEmailClient;
  private apiKey: string;
  private fromEmail: string;
  private dailyCounter = 0;
  private lastReset = Date.now();

  private constructor() {
    this.apiKey = process.env.RESEND_API_KEY || '';
    this.fromEmail = process.env.RESEND_FROM_EMAIL || 'SNAPSlot <onboarding@resend.dev>';
  }

  public static getInstance(): ResendEmailClient {
    if (!ResendEmailClient.instance) {
      ResendEmailClient.instance = new ResendEmailClient();
    }
    return ResendEmailClient.instance;
  }

  private resetDailyCounter(): void {
    const oneDay = 24 * 60 * 60 * 1000;
    if (Date.now() - this.lastReset > oneDay) {
      this.dailyCounter = 0;
      this.lastReset = Date.now();
    }
  }

  public async sendEmail(options: SendEmailOptions): Promise<EmailDispatchResult> {
    this.resetDailyCounter();
    const key = this.apiKey || process.env.RESEND_API_KEY;

    if (!key) {
      console.log(`[EMAIL DISPATCH - SIMULATED / ZERO COST] To: ${options.to} | Subject: "${options.subject}"`);
      return {
        success: true,
        simulated: true,
        messageId: `sim_${Date.now()}`,
        provider: 'console-fallback'
      };
    }

    if (this.dailyCounter >= 100) {
      console.warn('[EMAIL WARNING] Resend free daily quota of 100 emails reached. Falling back to simulated log.');
      return {
        success: true,
        simulated: true,
        messageId: `quota_fallback_${Date.now()}`,
        provider: 'console-fallback'
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          from: this.fromEmail,
          to: Array.isArray(options.to) ? options.to : [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text || options.subject,
          tags: options.tags
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error(`[RESEND ERROR] Status ${response.status}:`, errorData);
        return {
          success: false,
          error: `Resend HTTP ${response.status}`,
          provider: 'resend-free'
        };
      }

      const data = await response.json();
      this.dailyCounter++;
      return {
        success: true,
        messageId: data.id,
        provider: 'resend-free'
      };
    } catch (err: any) {
      console.error('[RESEND DISPATCH FAILED]', err.message);
      return {
        success: false,
        error: err.message,
        provider: 'resend-free'
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * 1. Send OTP / Registration Email
   */
  public async sendOtpEmail(to: string, otp: string, fullName: string): Promise<EmailDispatchResult> {
    const subject = `Your SNAPSlot Verification OTP: ${otp}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; rounded: 16px;">
        <h2 style="color: #0f172a; margin-bottom: 8px;">Verify Your SNAPSlot Account</h2>
        <p style="color: #475569; font-size: 14px;">Hello ${fullName || 'Guest'},</p>
        <p style="color: #475569; font-size: 14px;">Use the 6-digit one-time password below to complete your registration or login:</p>
        <div style="background: #f1f5f9; padding: 16px; border-radius: 12px; text-align: center; margin: 24px 0;">
          <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #2563eb;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 12px;">This OTP is valid for 10 minutes. For your security, do not share this code with anyone.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 11px;">SNAPSlot Micro-Stays & Living — Guaranteed Seamless Check-ins.</p>
      </div>
    `;
    return this.sendEmail({ to, subject, html, text: `Your SNAPSlot OTP is ${otp}. Valid for 10 minutes.` });
  }

  /**
   * 2. Send Booking Confirmation Voucher
   */
  public async sendBookingVoucher(params: {
    to: string;
    guestName: string;
    bookingCode: string;
    hotelName: string;
    checkInTime: string;
    durationHours: number;
    checkinPin: string;
    totalAmount: number;
  }): Promise<EmailDispatchResult> {
    const subject = `Confirmed: Booking ${params.bookingCode} at ${params.hotelName}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #0f172a; margin: 0;">Booking Confirmed! 🎉</h2>
          <p style="color: #10b981; font-weight: 700; font-size: 14px; margin: 4px 0 0;">Guaranteed Room Slot Locked</p>
        </div>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
          <p style="margin: 0 0 6px; font-size: 12px; color: #1e40af; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">SecurePass Check-in PIN</p>
          <div style="font-size: 28px; font-weight: 800; color: #1d4ed8; letter-spacing: 4px;">${params.checkinPin}</div>
          <p style="margin: 6px 0 0; font-size: 12px; color: #3b82f6;">Present this 6-digit PIN or your SecurePass QR at the front desk for instant 10-second check-in.</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; color: #64748b;">Booking Reference:</td>
            <td style="padding: 8px 0; font-weight: 700; color: #0f172a; text-align: right;">${params.bookingCode}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; color: #64748b;">Property:</td>
            <td style="padding: 8px 0; font-weight: 700; color: #0f172a; text-align: right;">${params.hotelName}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; color: #64748b;">Check-in Slot:</td>
            <td style="padding: 8px 0; font-weight: 700; color: #0f172a; text-align: right;">${params.checkInTime} (${params.durationHours} Hours)</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #64748b;">Total Paid:</td>
            <td style="padding: 8px 0; font-weight: 800; color: #059669; text-align: right;">₹${params.totalAmount}</td>
          </tr>
        </table>
        <p style="color: #64748b; font-size: 12px; line-height: 1.5;">Hotel contact numbers and exact Google Maps directions are now unlocked in your SNAPSlot app dashboard under <b>My Bookings</b>.</p>
      </div>
    `;
    return this.sendEmail({ to: params.to, subject, html, text: `Booking confirmed at ${params.hotelName}. Reference: ${params.bookingCode}, PIN: ${params.checkinPin}` });
  }

  /**
   * 3. Send Cancellation & Refund Email
   */
  public async sendCancellationNotice(params: {
    to: string;
    bookingCode: string;
    hotelName: string;
    refundAmount: number;
    reason?: string;
  }): Promise<EmailDispatchResult> {
    const subject = `Cancelled: Booking ${params.bookingCode} at ${params.hotelName}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
        <h2 style="color: #e11d48; margin-top: 0;">Booking Cancelled</h2>
        <p style="color: #475569; font-size: 14px;">Your reservation <b>${params.bookingCode}</b> at <b>${params.hotelName}</b> has been successfully cancelled.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0; font-size: 13px; color: #64748b;">Refund Initiated:</p>
          <div style="font-size: 24px; font-weight: 800; color: #059669; margin: 4px 0;">₹${params.refundAmount}</div>
          <p style="margin: 0; font-size: 12px; color: #64748b;">Processed to your original source of payment within 5-7 bank business days.</p>
        </div>
      </div>
    `;
    return this.sendEmail({ to: params.to, subject, html });
  }
}

export const resendEmailClient = ResendEmailClient.getInstance();
