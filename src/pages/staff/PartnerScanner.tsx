import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  QrCode, CheckCircle2, AlertCircle, RefreshCw, 
  Camera, Hash, UserCheck, Shield, Clock, MapPin, 
  Sparkles, ArrowRight, Volume2, ShieldCheck, Key, User, Phone, Check,
  Wifi, Lock, EyeOff, Search, Smartphone
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export const PartnerScanner: React.FC = () => {
  const { bookings, verifySecurePass, checkOutGuest, scanLogs, hotels } = useAppStore();

  const [inputCode, setInputCode] = useState('');
  const [selectedVenue, setSelectedVenue] = useState(hotels[0]?.id || '');
  const [activeTab, setActiveTab] = useState<'camera' | 'pin' | 'fallback'>('camera');
  const [fallbackSearchId, setFallbackSearchId] = useState('');
  const [lastScanResult, setLastScanResult] = useState<{
    success: boolean;
    result: string;
    booking?: any;
    message: string;
  } | null>(null);

  // 30-Second Privacy Auto-Clear Timer
  const [autoClearSeconds, setAutoClearSeconds] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Optional Risk-Policy Guest OTP Challenge
  const [otpChallengeActive, setOtpChallengeActive] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);

  // Simulated live scanner line animation
  const [scanPulse, setScanPulse] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setScanPulse(p => (p + 1) % 100);
    }, 40);
    return () => clearInterval(interval);
  }, []);

  // Handle Privacy 30-second countdown
  useEffect(() => {
    if (lastScanResult?.success) {
      setAutoClearSeconds(30);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setAutoClearSeconds(prev => {
          if (prev === null || prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setLastScanResult(null);
            setOtpChallengeActive(false);
            setOtpVerified(false);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setAutoClearSeconds(null);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [lastScanResult]);

  const clearScreenImmediately = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setAutoClearSeconds(null);
    setLastScanResult(null);
    setOtpChallengeActive(false);
    setOtpVerified(false);
  };

  const handleVerify = (codeToVerify: string) => {
    if (!codeToVerify.trim()) return;
    const res = verifySecurePass(codeToVerify, selectedVenue, 'Duty Manager (Reception)');
    setLastScanResult(res);
    setInputCode('');
  };

  const handleCheckOut = (bookingId: string) => {
    const res = checkOutGuest(bookingId);
    if (res.success) {
      setLastScanResult({
        success: true,
        result: 'checked_out',
        booking: res.booking,
        message: 'Guest check-out completed! Status transitioned to Completed. Housekeeping notified.'
      });
    }
  };

  // Helper demo scan triggers
  const triggerDemoScan = (type: 'valid' | 'duplicate' | 'expired') => {
    if (bookings.length === 0) {
      setLastScanResult({
        success: false,
        result: 'no_bookings',
        message: 'No active bookings in system. Please book a stay first from homepage!'
      });
      return;
    }

    if (type === 'valid') {
      const confirmed = bookings.find(b => b.status === 'confirmed' && (!b.booking_type || b.booking_type === 'hotel'));
      if (confirmed) {
        handleVerify(confirmed.qr_token || confirmed.booking_code);
      } else {
        handleVerify(bookings[0].booking_code);
      }
    } else if (type === 'duplicate') {
      const checkedIn = bookings.find(b => b.status === 'checked_in');
      if (checkedIn) {
        handleVerify(checkedIn.qr_token || checkedIn.booking_code);
      } else {
        handleVerify(bookings[0].booking_code);
        setTimeout(() => handleVerify(bookings[0].booking_code), 500);
      }
    } else {
      handleVerify('SNP-EXPIRED-999');
    }
  };

  // Mask sensitive token to never expose raw 256-bit entropy in UI/logs
  const maskToken = (token?: string) => {
    if (!token) return 'SS-HTL-••••••••';
    return token.substring(0, 10) + '••••••••' + token.substring(token.length - 4);
  };

  if (import.meta.env.PROD) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <section className="max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">SecurePass check-in is not live</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            The production scanner is disabled until check-in can verify and redeem each pass atomically against the booking database.
          </p>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Terminal Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Hotel Front-Desk SecurePass Terminal</span>
            </div>
            <h1 className="text-3xl font-black font-serif text-slate-900">
              Express Guest Check-in Terminal
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Single-use 256-bit token verification with automatic 30s privacy screen wipe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Online Authoritative Sync Indicator */}
            <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full flex items-center gap-2 text-xs font-bold text-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span>Online Server Sync Active</span>
            </div>

            {/* Venue Selector */}
            <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Assigned Hotel</span>
                <select
                  value={selectedVenue}
                  onChange={(e) => setSelectedVenue(e.target.value)}
                  className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  {hotels.map(h => (
                    <option key={h.id} value={h.id}>{h.name} ({h.area})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ── MAIN 2-COLUMN SCANNER CONSOLE ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Interactive Scanner Viewfinder (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
              
              {/* Mode Switcher Tabs */}
              <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'camera'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-4 h-4 text-blue-600" />
                  <span>Optical Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('pin')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'pin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Hash className="w-4 h-4 text-blue-600" />
                  <span>6-Digit PIN</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('fallback')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'fallback'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Search className="w-4 h-4 text-blue-600" />
                  <span>Manual Lookup</span>
                </button>
              </div>

              {/* Viewfinder Graphic */}
              {activeTab === 'camera' && (
                <div className="relative aspect-4/3 sm:aspect-16/10 rounded-2xl bg-slate-950 overflow-hidden flex flex-col items-center justify-center p-6 text-white shadow-inner">
                  {/* Subtle Grid backdrop */}
                  <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none" />

                  {/* Laser Scan Line */}
                  <div 
                    className="absolute left-8 right-8 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_12px_#3b82f6] transition-all duration-75 pointer-events-none"
                    style={{ top: `${15 + (scanPulse % 70)}%` }}
                  />

                  {/* Target Crosshairs */}
                  <div className="relative w-48 h-48 sm:w-56 sm:h-56 border-2 border-dashed border-blue-400/40 rounded-3xl flex flex-col items-center justify-center p-4">
                    <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-blue-500 rounded-tl-xl" />
                    <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-blue-500 rounded-tr-xl" />
                    <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-blue-500 rounded-bl-xl" />
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-blue-500 rounded-br-xl" />
                    
                    <QrCode className="w-20 h-20 text-blue-400 opacity-60 animate-pulse" />
                    <span className="text-[11px] font-bold text-slate-200 mt-3 tracking-wide">
                      Scan Opaque SecurePass QR
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                    <Volume2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>Real-time server verification active</span>
                  </div>
                </div>
              )}

              {/* Manual PIN Mode */}
              {activeTab === 'pin' && (
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Enter 6-Digit Guest Check-in PIN
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={inputCode}
                      onChange={(e) => setInputCode(e.target.value)}
                      placeholder="e.g. 849201"
                      className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-lg font-mono font-bold tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <Button 
                      variant="primary" 
                      onClick={() => handleVerify(inputCode)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 font-bold"
                    >
                      Verify PIN
                    </Button>
                  </div>
                </div>
              )}

              {/* Authorized Manual Fallback Mode (Part 6I) */}
              {activeTab === 'fallback' && (
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-blue-600" />
                      Authorized Manual Fallback Search
                    </span>
                    <p className="text-xs text-slate-500">
                      If camera lens is obstructed or token unreadable, verify directly using booking reference code. Locally decoded screenshots are strictly prohibited from offline approval.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={fallbackSearchId}
                      onChange={(e) => setFallbackSearchId(e.target.value)}
                      placeholder="e.g. SS-HTL-7788 or booking code"
                      className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono font-bold uppercase tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <Button 
                      variant="primary" 
                      onClick={() => handleVerify(fallbackSearchId)}
                      className="bg-slate-900 hover:bg-black text-white px-5 font-bold text-xs"
                    >
                      Search & Verify
                    </Button>
                  </div>
                </div>
              )}

              {/* Fast Test Trigger Buttons for Simulation */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  One-Tap Reception Test Triggers
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => triggerDemoScan('valid')}
                    className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left transition-colors"
                  >
                    <span className="text-xs font-extrabold text-blue-700 block flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> 1. Valid Check-in
                    </span>
                    <span className="text-[10px] text-blue-600/80">Dismiss token + Hand Key</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerDemoScan('duplicate')}
                    className="p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-left transition-colors"
                  >
                    <span className="text-xs font-extrabold text-amber-800 block flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> 2. Replay / Duplicate
                    </span>
                    <span className="text-[10px] text-amber-700">Token already dismissed</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerDemoScan('expired')}
                    className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-left transition-colors"
                  >
                    <span className="text-xs font-extrabold text-rose-800 block flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-rose-600" /> 3. Invalid Pass
                    </span>
                    <span className="text-[10px] text-rose-700">Rejection chime</span>
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* Right Column: Live Result Pass & Details (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Live Scan Result Card with 30s Privacy Countdown (Part 6G) */}
            {lastScanResult ? (
              <div className={`p-6 rounded-3xl border shadow-sm animate-in fade-in zoom-in-95 duration-150 ${
                lastScanResult.success 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950' 
                  : 'bg-rose-50 border-rose-300 text-rose-950'
              }`}>
                {/* 30s Privacy Countdown Bar */}
                {lastScanResult.success && autoClearSeconds !== null && (
                  <div className="mb-4 p-2 bg-emerald-100/80 border border-emerald-300 rounded-xl flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-emerald-900">
                      <EyeOff className="w-3.5 h-3.5 text-emerald-700" />
                      Privacy: Clearing screen in {autoClearSeconds}s
                    </span>
                    <button
                      type="button"
                      onClick={clearScreenImmediately}
                      className="px-2 py-0.5 bg-white rounded-md text-[10px] font-bold text-emerald-800 hover:bg-emerald-50 border border-emerald-200 shadow-2xs"
                    >
                      Clear Now
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    lastScanResult.success ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}>
                    {lastScanResult.success ? <CheckCircle2 className="w-7 h-7" /> : <AlertCircle className="w-7 h-7" />}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">
                      {lastScanResult.success ? 'Server Verified & QR Dismissed' : 'Check-in Rejected'}
                    </h3>
                    <p className="text-xs opacity-80 font-medium">
                      {lastScanResult.message}
                    </p>
                  </div>
                </div>

                {lastScanResult.booking && (
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs text-slate-800 space-y-2 mt-4 font-medium shadow-xs">
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Booking Ref:</span>
                      <span className="font-mono font-bold text-slate-900">{lastScanResult.booking.booking_code}</span>
                    </div>

                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Guest Name:</span>
                      <span className="font-bold text-slate-900">
                        {lastScanResult.booking.guest_name || lastScanResult.booking.profile?.full_name || 'Aditya Verma'}
                      </span>
                    </div>

                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Room / Unit:</span>
                      <span className="font-bold text-blue-600">{lastScanResult.booking.room?.name || 'Executive Hourly Suite'}</span>
                    </div>

                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Slot Window:</span>
                      <span className="font-bold">{lastScanResult.booking.check_in_time} – {lastScanResult.booking.check_out_time} ({lastScanResult.booking.duration_hours}h)</span>
                    </div>

                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Payment Status:</span>
                      <span className={`font-bold ${lastScanResult.booking.payment_status === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {lastScanResult.booking.payment_status === 'paid' ? 'Paid Online ✓' : `Pay at Hotel (Collect ${formatCurrency(lastScanResult.booking.total_amount)})`}
                      </span>
                    </div>

                    {/* Pay at Hotel Immediate Cash Collection Alert */}
                    {(lastScanResult.booking.payment_id?.startsWith('pay_at_hotel') || lastScanResult.booking.payment_method === 'pay_at_hotel') && (
                      <div className="p-3 bg-amber-100/90 border-2 border-amber-400 rounded-xl space-y-1 text-amber-950">
                        <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
                          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                          <span>PAY AT HOTEL: COLLECT CASH AT DESK</span>
                        </div>
                        <div className="text-base font-black text-amber-900">
                          Collect {formatCurrency(lastScanResult.booking.total_amount)}
                        </div>
                        <p className="text-[10px] text-amber-800 font-medium">
                          SnapSlot 15% Commission ({formatCurrency(Math.round(lastScanResult.booking.room_price * 0.15))}) recorded to partner ledger.
                        </p>
                      </div>
                    )}

                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Masked Token Hash:</span>
                      <span className="font-mono text-[10px] text-slate-500 truncate max-w-[170px]">
                        {maskToken(lastScanResult.booking.qr_token)}
                      </span>
                    </div>

                    {/* Mandatory Front-Desk Verification Notice (Part 6D) */}
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed font-medium">
                      <p className="font-bold flex items-center gap-1.5 text-amber-800 mb-1">
                        <Shield className="w-3.5 h-3.5 text-amber-600" />
                        Mandatory Staff Verification Notice:
                      </p>
                      Match the guest with their valid identity document according to the property's check-in policy. The QR is a single-use booking verification token, not a government identity document.
                    </div>

                    {/* Optional Risk-Policy Secondary Guest OTP (Part 6H) */}
                    <div className="pt-2 border-t border-slate-100">
                      {!otpChallengeActive ? (
                        <button
                          type="button"
                          onClick={() => setOtpChallengeActive(true)}
                          className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-slate-600" />
                          <span>Trigger Risk-Policy Guest OTP Challenge</span>
                        </button>
                      ) : (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-2">
                          <span className="text-[10px] font-bold text-blue-900 block">
                            Enter 4-Digit OTP sent to guest mobile ending in ••45:
                          </span>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={4}
                              value={enteredOtp}
                              onChange={(e) => setEnteredOtp(e.target.value)}
                              placeholder="e.g. 8492"
                              className="w-28 px-3 py-1.5 bg-white border border-blue-300 rounded-lg text-sm font-mono font-bold text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => setOtpVerified(true)}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold"
                            >
                              Confirm OTP
                            </button>
                          </div>
                          {otpVerified && (
                            <span className="text-[10px] font-bold text-emerald-700 block flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 text-emerald-600" /> Guest Identity Confirmed via Mobile OTP
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons: Check-in vs Separate Checkout (Part 6F) */}
                    <div className="pt-3 flex flex-col gap-2">
                      {lastScanResult.booking.status === 'checked_in' ? (
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => handleCheckOut(lastScanResult.booking.id)}
                            className="w-full py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-black transition-colors"
                          >
                            Perform Checkout & Mark Completed
                          </button>
                          <span className="text-[10px] text-slate-500 block text-center">
                            Checkout is a distinct staff action. Entry QR is deactivated and cannot be reused.
                          </span>
                        </div>
                      ) : (
                        <div className="w-full py-2 bg-emerald-100 text-emerald-800 text-center font-bold rounded-xl text-xs flex items-center justify-center gap-1.5">
                          <Key className="w-4 h-4" />
                          <span>Room Key Handover Authorized · QR Dismissed</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center shadow-xs space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <QrCode className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Ready for Guest Check-in</h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                  Scan guest's digital SecurePass QR or enter their 6-digit PIN. Identity is verified and the single-use token is automatically dismissed upon key release.
                </p>
                <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-slate-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>30s Privacy Screen Shield Active</span>
                </div>
              </div>
            )}

            {/* Live Scan Log History (Never logs raw QR token) */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Recent Terminal Scans
                </h4>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">Live</span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {scanLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-3 text-center">No scans recorded yet in this session.</p>
                ) : (
                  scanLogs.slice(0, 5).map((log, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-medium">
                      <div>
                        <span className="font-mono font-bold text-slate-900 block">{log.booking_code}</span>
                        <span className="text-[10px] text-slate-500">{new Date(log.scanned_at).toLocaleTimeString()} · {log.staff_name}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.result === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {log.result === 'success' ? 'Approved & Dismissed' : 'Rejected'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
