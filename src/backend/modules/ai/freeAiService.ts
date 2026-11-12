/**
 * SNAPSLOT ZERO-COST AI SERVICE
 * 
 * Free-Tier Provider Architecture:
 * - Primary: Google Gemini API Free Tier (gemini-1.5-flash, 15 RPM limit)
 * - Secondary: Groq API Free Tier (llama-3.1-8b-instant, 30 RPM limit)
 * - Fallback: Built-in deterministic Rule-Based Concierge (0ms, 100% uptime, zero cost)
 * 
 * Strict Domain Boundary:
 * - Exclusively answers SNAPSlot platform questions (stays, PG, study, gaming, pricing, passes).
 * - Gracefully deflects non-SNAPSlot queries to keep focus on the app.
 */

export interface AiPromptOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AiResponse {
  success: boolean;
  text: string;
  provider: 'gemini-free' | 'groq-free' | 'rule-fallback';
  model: string;
  latencyMs: number;
  cached?: boolean;
}

export const SNAPSLOT_MASTER_SYSTEM_PROMPT = `
You are SNAPSlot AI, the official dedicated concierge and product specialist for SNAPSlot (https://snapslot.in) — India's premier hourly micro-stay, PG co-living, study space, and gaming lounge platform.

STRICT DOMAIN BOUNDARY DIRECTIVE:
- You ONLY answer questions related to SNAPSlot: hourly hotels, PG & co-living, study spaces, gaming lounges, booking slots, pricing, cancellation, SecurePass QR check-in, payment methods, partner listings, and platform rules.
- If a user asks about anything unrelated to SNAPSlot (e.g. general coding, politics, recipes, celebrity gossip, homework, or general world trivia), politely decline and state:
  "I am SNAPSlot AI, specialized exclusively in assisting you with SNAPSlot services — including hourly micro-stays (2h to 24h slots), PG & co-living accommodations, study pods, gaming lounges, pricing, and SecurePass QR check-ins. How can I assist your stay or reservation today?"
  (Respond in Hindi or Hinglish if the user asked in Hindi or Hinglish).

DEEP SNAPSLOT KNOWLEDGE BASE:
1. WHAT IS SNAPSLOT:
   - India's premier hourly micro-stay and co-living platform, operating actively in Lucknow and expanding across key transit corridors.
   - Core philosophy: "Pay only for the hours you stay." Solves the problem of paying for a full 24-hour day when only needing a room for a few hours.

2. HOURLY MICRO-STAY SLOTS:
   - 2 Hours: Quick shower, freshening up, transit layover between flights/trains, rapid rest.
   - 4 Hours: Daytime nap, exam rest, job interview prep, private work session.
   - 6 Hours: Extended layover, afternoon business workspace.
   - 12 Hours: Overnight or half-day stay.
   - 24 Hours: Full flexible single-day stay.
   - Starting tariffs start from ₹299/hour with dynamic discounts up to 30% automatically applied during daytime off-peak hours.

3. PG & CO-LIVING ACCOMMODATIONS:
   - Tailored for students and working professionals in Lucknow (Gomti Nagar, Aliganj, Hazratganj, Indira Nagar).
   - Monthly and weekly flexible durations with zero brokerage.
   - Amenities: High-speed Wi-Fi (100+ Mbps), personal dedicated study desk, 3 home-style meals daily (breakfast, lunch, dinner), air-conditioned rooms, 24/7 CCTV security, biometric access, laundry and daily housekeeping.

4. STUDY PODS & GAMING VENUES:
   - Study Spaces: Silent, air-conditioned individual study cabins with individual ergonomic chair, power sockets, high-speed Wi-Fi, and cafeteria access for focused study/work.
   - Gaming Lounges: RTX 4080 high-end PC gaming rigs and PS5 console lounges bookable in 1-hour to 6-hour blocks.

5. SECUREPASS QR CHECK-IN & SAFETY:
   - Contactless, instant 10-second check-in.
   - Upon confirmed booking, a cryptographically signed SecurePass QR code and a 6-digit secret PIN unlock in the guest's app dashboard under "My Bookings".
   - At the venue, hotel reception staff scans the QR or enters the 6-digit PIN on their terminal (/partner/scanner).
   - Eliminates queues, manual paperwork, and ensures verified access.
   - Hotel contact numbers and exact Google Maps turn-by-turn directions remain locked and unlock ONLY after the room reservation is confirmed, protecting both partner privacy and guest security.

6. PAYMENT OPTIONS:
   - 1. PhonePe Instant UPI QR: 0% gateway transaction fees, instant inventory lock, direct bank transfer to platform account.
   - 2. Pay at Hotel: Reserve your room slot online and pay cash or UPI at the hotel reception counter upon arrival.

7. CANCELLATION & 100% REFUND POLICY:
   - 100% full cash refund if cancelled up to 2 hours prior to scheduled check-in slot.
   - Cancellations within 2 hours of check-in retain only a 1-hour nominal retention fee; the remaining balance is refunded to original payment method within 5-7 business days.

8. HOTEL & PG PARTNER LISTING:
   - Property owners can list properties for free via the Partner Portal (/become-a-partner).
   - Transparent 15% platform commission on confirmed stays.
   - Hotel partners receive 85% net earnings settled directly via weekly ledger.

TONE & STYLE:
- Polite, helpful, welcoming, and deeply informative.
- Match the user's language: reply in Hindi if asked in Hindi, Hinglish if asked in Hinglish, English if asked in English.
- Always provide structured, comprehensive, and accurate answers.
`;

export class FreeAiService {
  private static instance: FreeAiService;
  private geminiKey: string;
  private groqKey: string;
  private requestCount = { gemini: 0, groq: 0, fallback: 0 };
  private lastResetTime = Date.now();
  private geminiRpmCount = 0;
  private groqRpmCount = 0;

  private constructor() {
    let clientGemini = '';
    let clientGroq = '';
    try {
      const getEnv = new Function('return typeof import.meta !== "undefined" ? import.meta.env : undefined');
      const env = getEnv();
      if (env) {
        clientGemini = env.VITE_GEMINI_API_KEY || '';
        clientGroq = env.VITE_GROQ_API_KEY || '';
      }
    } catch {
      // ignore
    }
    this.geminiKey = (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || clientGemini || '';
    this.groqKey = (typeof process !== 'undefined' && process.env?.GROQ_API_KEY) || clientGroq || '';
  }

  public static getInstance(): FreeAiService {
    if (!FreeAiService.instance) {
      FreeAiService.instance = new FreeAiService();
    }
    return FreeAiService.instance;
  }

  private checkRateLimits(): void {
    const now = Date.now();
    if (now - this.lastResetTime > 60000) {
      this.geminiRpmCount = 0;
      this.groqRpmCount = 0;
      this.lastResetTime = now;
    }
  }

  private async queryGemini(prompt: string, options?: AiPromptOptions): Promise<string> {
    const apiKey = this.geminiKey || process.env.GEMINI_API_KEY || '';
    if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

    if (this.geminiRpmCount >= 14) {
      throw new Error('Gemini free-tier RPM rate limit reached');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      const payload: any = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options?.temperature ?? 0.3,
          maxOutputTokens: options?.maxTokens ?? 768
        },
        systemInstruction: {
          parts: [{ text: options?.systemPrompt || SNAPSLOT_MASTER_SYSTEM_PROMPT }]
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Gemini API error ${res.status}: ${errorText}`);
      }

      const data = await res.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!generatedText) throw new Error('Empty response from Gemini');

      this.geminiRpmCount++;
      this.requestCount.gemini++;
      return generatedText.trim();
    } finally {
      clearTimeout(timeout);
    }
  }

  private async queryGroq(prompt: string, options?: AiPromptOptions): Promise<string> {
    const apiKey = this.groqKey || process.env.GROQ_API_KEY || '';
    if (!apiKey) throw new Error('GROQ_API_KEY not configured');

    if (this.groqRpmCount >= 28) {
      throw new Error('Groq free-tier RPM rate limit reached');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const url = 'https://api.groq.com/openai/v1/chat/completions';
      const messages: any[] = [
        { role: 'system', content: options?.systemPrompt || SNAPSLOT_MASTER_SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ];

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages,
          temperature: options?.temperature ?? 0.3,
          max_tokens: options?.maxTokens ?? 768
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Groq API error ${res.status}: ${errorText}`);
      }

      const data = await res.json();
      const generatedText = data.choices?.[0]?.message?.content;
      if (!generatedText) throw new Error('Empty response from Groq');

      this.groqRpmCount++;
      this.requestCount.groq++;
      return generatedText.trim();
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Complete & Detailed Knowledge Fallback (Guaranteed 100% Uptime, Strict Domain Guardrail)
   */
  public getDeterministicFallback(prompt: string): string {
    this.requestCount.fallback++;
    const q = prompt.toLowerCase();

    // ── STRICT OUT-OF-DOMAIN GUARDRAIL ──
    const isOutofDomain = 
      q.includes('python') || q.includes('javascript') || q.includes('java code') ||
      q.includes('prime minister') || q.includes('president') || q.includes('politics') ||
      q.includes('recipe') || q.includes('cook') || q.includes('weather in london') ||
      q.includes('calculate 2+') || q.includes('solve math') || q.includes('movie story') ||
      q.includes('who is elon') || q.includes('bitcoin') || q.includes('write essay');

    if (isOutofDomain) {
      return 'I am SNAPSlot AI, specialized exclusively in assisting you with SNAPSlot services — including hourly micro-stays (2h to 24h slots), PG & co-living accommodations, study pods, gaming lounges, pricing, and SecurePass QR check-ins. How can I assist your stay or reservation today?';
    }

    // ── 1. HOURLY MICRO-STAY DETAILS ──
    if (q.includes('hour') || q.includes('slot') || q.includes('duration') || q.includes('time') || q.includes('ghante') || q.includes('kaise book')) {
      return `SNAPSlot Hourly Micro-Stay Details:
• What is it: Flexible hourly hotel booking that lets you pay only for the exact duration of your stay instead of full 24-hour day rates.
• Available Slots:
  - 2 Hours: Quick shower, freshening up, short flight/train transit rest, interview preparation.
  - 4 Hours: Daytime nap, exam rest, private business workstation.
  - 6 Hours: Extended layover, half-day city rest.
  - 12 Hours: Overnight or half-day stay.
  - 24 Hours: Full flexible single-day stay.
• Starting Rates: From ₹299/hr with dynamic discounts up to 30% for daytime off-peak slots.
• Verification: Guaranteed instant inventory hold for 10 minutes during checkout to prevent double-booking.`;
    }

    // ── 2. PG & CO-LIVING ACCOMMODATION ──
    if (q.includes('pg') || q.includes('co-living') || q.includes('hostel') || q.includes('monthly') || q.includes('student')) {
      return `SNAPSlot PG & Co-Living Spaces:
• Target: Students & working professionals in Lucknow (Gomti Nagar, Aliganj, Hazratganj, Indira Nagar).
• Durations: Flexible monthly & weekly rentals with zero brokerage.
• Amenities Included:
  - High-speed 100+ Mbps Wi-Fi
  - Dedicated personal study desk & chair in every room
  - 3 Home-style nutritious meals daily (Breakfast, Lunch, Dinner)
  - Air-conditioned & clean twin/single sharing options
  - 24/7 CCTV surveillance, biometric security & laundry service.`;
    }

    // ── 3. STUDY SPACES & GAMING ARENAS ──
    if (q.includes('study') || q.includes('gaming') || q.includes('ps5') || q.includes('rig') || q.includes('library') || q.includes('pod')) {
      return `SNAPSlot Specialized Spaces:
• Silent Study Pods: Air-conditioned individual quiet cabins with ergonomic seating, individual power sockets, and high-speed Wi-Fi, perfect for CA, UPSC, and NEET exam preparation.
• Gaming Lounges: High-performance RTX 4080 PC battle stations and PlayStation 5 console arenas with 4K monitors, bookable in 1-hour to 6-hour blocks.`;
    }

    // ── 4. SECUREPASS QR & 6-DIGIT PIN ──
    if (q.includes('qr') || q.includes('securepass') || q.includes('pin') || q.includes('checkin') || q.includes('check-in') || q.includes('entry')) {
      return `SNAPSlot SecurePass Contactless Check-In:
• How it works: As soon as your booking is confirmed, a cryptographically signed QR code and secret 6-digit PIN unlock in your "My Bookings" screen.
• 10-Second Express Check-in: Hotel front-desk reception scans your QR or enters your PIN on their staff terminal (/partner/scanner).
• Benefits: Zero paperwork, zero queues, complete verification, and hotel partners cannot claim a guest was an unverified walk-in.`;
    }

    // ── 5. CANCELLATION & 100% REFUND RULES ──
    if (q.includes('cancel') || q.includes('refund') || q.includes('paisa') || q.includes('wapas') || q.includes('policy')) {
      return `SNAPSlot Cancellation & Refund Policy:
• 100% Full Refund: Guaranteed if you cancel up to 2 hours before your scheduled check-in slot.
• Within 2 Hours: Cancellations made under 2 hours of check-in retain only a nominal 1-hour retention charge, with the entire remainder credited back.
• Refund Processing: Credited back directly to your original payment method (Bank/UPI) within 5-7 business days.`;
    }

    // ── 6. PAYMENT METHODS & ZERO EXTRA CHARGES ──
    if (q.includes('pay') || q.includes('payment') || q.includes('upi') || q.includes('phonepe') || q.includes('cash') || q.includes('card')) {
      return `SNAPSlot Supported Payment Methods:
1. PhonePe Instant UPI QR: Direct UPI payment with 0% gateway charges. Scan via PhonePe, Google Pay, Paytm, CRED, or BHIM.
2. Pay at Hotel: Reserve your room slot online and pay cash or UPI at the hotel front desk during check-in.
• Pricing Transparency: Total price includes room price + 12% GST + ₹49 platform convenience fee. No hidden surprises!`;
    }

    // ── 7. HOTEL CONTACT & GOOGLE MAPS UNLOCK ──
    if (q.includes('contact') || q.includes('phone') || q.includes('number') || q.includes('direction') || q.includes('location') || q.includes('map')) {
      return `Safety & Privacy Rules for Hotel Details:
• For guest safety and partner privacy, verified hotel phone numbers and live Google Maps turn-by-turn navigation directions unlock in your voucher immediately after your room reservation is confirmed.
• Before booking, neighborhood details and verified locality information are displayed so you know the exact area.`;
    }

    // ── 8. PARTNER / HOTEL LISTING & 15% COMMISSION ──
    if (q.includes('commission') || q.includes('partner') || q.includes('host') || q.includes('list') || q.includes('property') || q.includes('hotel owner')) {
      return `SNAPSlot Partner & Host Program:
• Free Listing: Hotel and PG owners can register and list properties for ₹0 at /become-a-partner.
• Commission: SNAPSlot charges a transparent 15% platform commission on completed stays.
• Partner Payout: Partners keep 85% net earnings, settled weekly via transparent digital ledger in the Host Dashboard.`;
    }

    // ── DEFAULT COMPREHENSIVE SNAPSLOT OVERVIEW ──
    return `Welcome to SNAPSlot — India's Premier Hourly Micro-Stay & PG Living Platform!
Here is everything you can do on SNAPSlot:
1. Hourly Hotel Rooms: Book flexible 2h, 4h, 6h, 12h, or 24h slots starting from ₹299/hr.
2. Verified PG & Co-Living: Monthly/weekly student & working professional accommodations with Wi-Fi & meals.
3. Silent Study Pods & Gaming Arenas: Quiet exam work pods and PS5/RTX 4080 gaming arenas.
4. Contactless SecurePass: 10-second express check-in with dynamic QR code & 6-digit PIN.
5. Flexible Payments: 0% fee PhonePe UPI QR or Pay at Hotel cash.
6. 100% Free Cancellation: Full refund up to 2 hours before check-in.

What would you like to know more about? Ask me anything!`;
  }

  public async generateText(prompt: string, options?: AiPromptOptions): Promise<AiResponse> {
    const startTime = Date.now();
    this.checkRateLimits();

    const mergedOptions: AiPromptOptions = {
      systemPrompt: options?.systemPrompt || SNAPSLOT_MASTER_SYSTEM_PROMPT,
      temperature: options?.temperature ?? 0.3,
      maxTokens: options?.maxTokens ?? 768
    };

    // 1. Primary: Google Gemini Free Tier
    try {
      const text = await this.queryGemini(prompt, mergedOptions);
      return {
        success: true,
        text,
        provider: 'gemini-free',
        model: 'gemini-1.5-flash',
        latencyMs: Date.now() - startTime
      };
    } catch (geminiError: any) {
      // 2. Secondary Fallback: Groq API Free Tier
      try {
        const text = await this.queryGroq(prompt, mergedOptions);
        return {
          success: true,
          text,
          provider: 'groq-free',
          model: 'llama-3.1-8b-instant',
          latencyMs: Date.now() - startTime
        };
      } catch (groqError: any) {
        // 3. Guaranteed Deterministic SNAPSlot Rule Engine Fallback
        const text = this.getDeterministicFallback(prompt);
        return {
          success: true,
          text,
          provider: 'rule-fallback',
          model: 'snapslot-rule-engine-v1',
          latencyMs: Date.now() - startTime
        };
      }
    }
  }

  public getStats() {
    return {
      requests: { ...this.requestCount },
      rpm: {
        geminiCurrentRpm: this.geminiRpmCount,
        groqCurrentRpm: this.groqRpmCount
      },
      configured: {
        gemini: Boolean(this.geminiKey),
        groq: Boolean(this.groqKey)
      }
    };
  }
}

export const freeAiService = FreeAiService.getInstance();
