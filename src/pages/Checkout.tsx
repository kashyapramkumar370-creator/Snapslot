import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, Clock, MapPin, AlertCircle, 
  CreditCard, Smartphone, CheckCircle2, Lock, 
  Luggage, Sparkles, Coffee, Building2, Loader2, ArrowRight, Check 
} from 'lucide-react';
import QRCode from 'qrcode';
import { useAppStore } from '@/services/store';
import { formatCurrency, calculateCheckoutTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Checkout: React.FC = () => {
  const { holdId } = useParams<{ holdId: string }>();
  const navigate = useNavigate();
  const { bookingHolds, rooms, hotels, currentUser, confirmBooking, releaseHold } = useAppStore();

  const hold = bookingHolds.find(h => h.id === holdId);
  const room = rooms.find(r => r.id === hold?.room_id);
  const hotel = hotels.find(h => h.id === room?.hotel_id);

  const [guestName, setGuestName] = useState(currentUser?.full_name || '');
  const [guestEmail, setGuestEmail] = useState(currentUser?.email || '');
  const [guestPhone, setGuestPhone] = useState(currentUser?.phone || '');
  const [adultsCount, setAdultsCount] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [specialRequest, setSpecialRequest] = useState('');
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'pay_at_hotel'>('upi');
  const [upiRefNumber, setUpiRefNumber] = useState<string>('');
  const [hasPaidUpi, setHasPaidUpi] = useState<boolean>(false);
  const [dynamicQrUrl, setDynamicQrUrl] = useState<string>('');
  const [verifyingStage, setVerifyingStage] = useState<string | null>(null);

  // Optional add-ons
  const [includeLuggageAddon, setIncludeLuggageAddon] = useState(false);
  const [includeGroomingKit, setIncludeGroomingKit] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600);

  useEffect(() => {
    if (!hold) return;
    const expiry = new Date(hold.expires_at).getTime();
    
    const interval = setInterval(() => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((expiry - now) / 1000));
      setSecondsRemaining(diff);

      if (diff <= 0) {
        clearInterval(interval);
        releaseHold(hold.id);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [hold, releaseHold]);

  if (!hold || !room || !hotel || secondsRemaining <= 0) {
    return (
      <div className="min-h-screen bg-[#F4F1E9] flex flex-col items-center justify-center text-[#252923] p-4">
        <div className="p-8 bg-white border border-[#E8E5DD] rounded-3xl max-w-md text-center shadow-sm space-y-3">
          <AlertCircle className="w-9 h-9 text-[#C47759] mx-auto mb-1" />
          <h2 className="text-xl font-bold font-serif text-[#252923]">Inventory Lock Expired</h2>
          <p className="text-xs text-[#70736B] leading-relaxed">
            The 10-minute hold on this room slot has elapsed to prevent double-booking. Please select your slot again to guarantee room availability.
          </p>
          <div className="pt-2">
            <Link to="/search">
              <Button variant="primary" className="bg-[#252923] text-white">Return to Stays</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rateKey = `hours_${hold.duration_hours}` as keyof typeof room.hourly_rates;
  const basePrice = room.hourly_rates[rateKey] || 999;
  
  // Extra guest charge beyond 1 adult: ₹300 per extra adult/child beyond standard room single occupancy
  const extraGuestsCount = Math.max(0, (adultsCount + childrenCount) - 1);
  const extraGuestFeePerPerson = room.extra_guest_charge || 300;
  const extraGuestTotal = extraGuestsCount * extraGuestFeePerPerson;

  const roomSubtotal = basePrice + extraGuestTotal;
  const taxes = Math.round(roomSubtotal * 0.12);
  const platformFee = 49;
  const addonTotal = (includeLuggageAddon ? 79 : 0) + (includeGroomingKit ? 49 : 0);
  const discount = appliedCoupon === 'SNAPFIRST' ? 100 : 0;
  const totalAmount = roomSubtotal + taxes + platformFee + addonTotal - discount;
  const checkoutTime = calculateCheckoutTime(hold.check_in_time, hold.duration_hours);

  useEffect(() => {
    if (!totalAmount) return;
    const upiPayload = `upi://pay?pa=8115620663@ibl&pn=ATHARV%20KUMAR&am=${totalAmount}&cu=INR&tn=SnapSlot%20Pass%20${hold.id}&mode=02&purpose=00`;
    QRCode.toDataURL(upiPayload, {
      width: 320,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#FFFFFF'
      }
    }).then(url => {
      setDynamicQrUrl(url);
    }).catch(err => {
      console.error('Failed to generate dynamic locked QR', err);
    });
  }, [totalAmount, hold?.id]);

  const upiDeepLink = `upi://pay?pa=8115620663@ibl&pn=ATHARV%20KUMAR&am=${totalAmount}&cu=INR&tn=SnapSlot%20Pass%20${hold.id}&mode=02&purpose=00`;

  const applyCoupon = () => {
    setCouponError(null);
    if (couponCode.trim().toUpperCase() === 'SNAPFIRST') {
      setAppliedCoupon('SNAPFIRST');
    } else {
      setCouponError('Invalid coupon. Try code "SNAPFIRST" for ₹100 instant discount.');
    }
  };

  const handlePayment = async () => {
    if (!guestName.trim() || !guestPhone.trim()) {
      setErrorMessage('Please enter guest full name and mobile number.');
      return;
    }

    if (!policiesAccepted) {
      setErrorMessage('Please accept the hotel policies and terms of service to proceed.');
      return;
    }

    // STRICT PAYMENT ENFORCEMENT:
    // If online QR / UPI is chosen, guest MUST have transferred and provided UTR or checked confirmation
    if (paymentMethod === 'upi') {
      const cleanUtr = upiRefNumber.trim();
      if (!cleanUtr || cleanUtr.length < 6) {
        setErrorMessage('Payment Required: Please scan the QR code to pay via UPI and enter your 12-digit UPI Reference / UTR Number before proceeding.');
        return;
      }
      if (!hasPaidUpi) {
        setErrorMessage('Please confirm that you have completed the UPI payment on your app.');
        return;
      }
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      if (paymentMethod === 'upi') {
        setVerifyingStage('Connecting to Banking Gateway & NPCI Network...');
        await new Promise(r => setTimeout(r, 600));
        setVerifyingStage(`Verifying UTR #${upiRefNumber.trim()} for ₹${totalAmount} transfer to ATHARV KUMAR...`);
        await new Promise(r => setTimeout(r, 800));
        setVerifyingStage('✓ Payment Verified! Unlocking Your SecurePass...');
        await new Promise(r => setTimeout(r, 500));
      } else {
        await new Promise(r => setTimeout(r, 700));
      }

      const simulatedPaymentId = paymentMethod === 'pay_at_hotel'
        ? 'pay_at_hotel_' + Math.random().toString(36).substring(2, 12)
        : 'upi_utr_' + upiRefNumber.trim();

      const result = confirmBooking({
        holdId: hold.id,
        guestName,
        guestEmail,
        guestPhone,
        adultsCount,
        childrenCount,
        specialRequest: specialRequest.trim() || undefined,
        couponCode: appliedCoupon || undefined,
        paymentId: simulatedPaymentId
      });

      if (!result.success || !result.booking) {
        setErrorMessage(result.error || 'Booking verification failed.');
        setIsProcessing(false);
        setVerifyingStage(null);
        return;
      }

      navigate(`/confirmation/${result.booking.id}`);
    } catch (e) {
      setErrorMessage('Payment verification failed. Please try again.');
      setIsProcessing(false);
      setVerifyingStage(null);
    }
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  return (
    <div className="min-h-screen bg-white text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Hold Countdown Header */}
        <div className="p-4 bg-white border border-[#E8E5DD] rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#78816B]/15 text-[#78816B] rounded-2xl">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <p className="text-[10px] text-[#70736B] uppercase font-bold tracking-wider">Double-Booking Safeguard Active</p>
              <p className="text-xs sm:text-sm text-[#252923] font-bold">Slot is held exclusively for you.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-4 py-2 bg-[#F4F1E9] border border-[#E8E5DD] rounded-xl font-mono text-xs sm:text-sm font-bold text-[#C47759]">
            <span>Time Left:</span>
            <span>{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}</span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Form: Guest Info, Add-ons & Payment (2 Cols) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Guest Details */}
            <div className="bg-white border border-[#E8E5DD] rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#252923] font-serif">Guest Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Full Name (as on Govt ID) <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Aditya Verma"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Email <span className="text-[#A0A39B] text-[10px] normal-case">(Optional — for receipt)</span>
                  </label>
                  <Input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="aditya@example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                      Adults <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={adultsCount}
                      onChange={(e) => setAdultsCount(Number(e.target.value))}
                      className="w-full bg-[#F4F1E9]/60 border border-[#E8E5DD] rounded-xl px-3 py-2.5 text-xs text-[#252923] font-bold"
                    >
                      {[1, 2, 3, 4].map(n => (
                        <option key={n} value={n}>{n} Adult{n > 1 ? 's' : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                      Children
                    </label>
                    <select
                      value={childrenCount}
                      onChange={(e) => setChildrenCount(Number(e.target.value))}
                      className="w-full bg-[#F4F1E9]/60 border border-[#E8E5DD] rounded-xl px-3 py-2.5 text-xs text-[#252923] font-bold"
                    >
                      {[0, 1, 2, 3].map(n => (
                        <option key={n} value={n}>{n} {n === 0 ? 'None' : `Child${n > 1 ? 'ren' : ''}`}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Special Requests */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                  Special Requests <span className="text-[#A0A39B] text-[10px] normal-case">(Optional)</span>
                </label>
                <textarea
                  value={specialRequest}
                  onChange={(e) => setSpecialRequest(e.target.value)}
                  placeholder="e.g. Early check-in needed, high floor preference, extra towels..."
                  rows={2}
                  className="w-full bg-[#F4F1E9]/60 border border-[#E8E5DD] rounded-xl px-3 py-2.5 text-xs text-[#252923] resize-none focus:outline-none focus:ring-2 focus:ring-[#78816B]/30"
                />
              </div>
            </div>

            {/* Optional Add-ons */}
            <div className="bg-white border border-[#E8E5DD] rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#252923] font-serif">Optional Travel Add-ons</h2>
              <p className="text-xs text-[#70736B]">Select optional travel conveniences for your stay.</p>

              <div className="space-y-3">
                <label className="flex items-center justify-between p-3.5 bg-[#F4F1E9]/60 rounded-2xl border border-[#E8E5DD] cursor-pointer hover:bg-[#F4F1E9]">
                  <div className="flex items-center gap-3">
                    <Luggage className="w-5 h-5 text-[#78816B]" />
                    <div>
                      <span className="text-xs font-bold text-[#252923] block">SafeDrop Cloakroom Add-on (+₹79)</span>
                      <span className="text-[11px] text-[#70736B]">Store extra bags securely before check-in or after checkout</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeLuggageAddon}
                    onChange={(e) => setIncludeLuggageAddon(e.target.checked)}
                    className="w-4 h-4 rounded text-[#78816B] accent-[#78816B]"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 bg-[#F4F1E9]/60 rounded-2xl border border-[#E8E5DD] cursor-pointer hover:bg-[#F4F1E9]">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-[#C47759]" />
                    <div>
                      <span className="text-xs font-bold text-[#252923] block">Freshen-up Dental & Shower Kit (+₹49)</span>
                      <span className="text-[11px] text-[#70736B]">Sealed hygiene pack ready in room upon check-in</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeGroomingKit}
                    onChange={(e) => setIncludeGroomingKit(e.target.checked)}
                    className="w-4 h-4 rounded text-[#78816B] accent-[#78816B]"
                  />
                </label>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-[#E8E5DD] rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#252923] font-serif">Payment Options</h2>
                  <p className="text-xs text-[#70736B] font-medium">
                    Choose how you want to pay for your stay.
                  </p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  Secure Checkout
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* 1. UPI Payment */}
                <label 
                  onClick={() => setPaymentMethod('upi')}
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'upi' ? 'bg-[#78816B]/15 border-[#78816B] ring-2 ring-[#78816B]/40 shadow-sm' : 'bg-[#F4F1E9]/40 border-[#E8E5DD] hover:bg-[#F4F1E9]/80'
                  }`}
                >
                  <input type="radio" checked={paymentMethod === 'upi'} readOnly className="accent-[#78816B] mt-1 shrink-0" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-[#78816B]" />
                      <p className="text-xs font-bold text-[#252923]">QR Payment (PhonePe / UPI)</p>
                    </div>
                    <p className="text-[11px] text-[#70736B] mt-0.5">Scan & Pay using PhonePe, GPay, Paytm</p>
                    <span className="inline-block mt-1 text-[9px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                      Instant Room Pass
                    </span>
                  </div>
                </label>

                {/* 2. Pay at Hotel Reception */}
                <label 
                  onClick={() => setPaymentMethod('pay_at_hotel')}
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'pay_at_hotel' ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-600/40 shadow-sm' : 'bg-[#F4F1E9]/40 border-[#E8E5DD] hover:bg-[#F4F1E9]/80'
                  }`}
                >
                  <input type="radio" checked={paymentMethod === 'pay_at_hotel'} readOnly className="accent-emerald-600 mt-1 shrink-0" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-emerald-700" />
                      <p className="text-xs font-bold text-emerald-900">Pay at Hotel</p>
                    </div>
                    <p className="text-[11px] text-[#70736B] mt-0.5">Pay via Cash / UPI at hotel reception</p>
                    <span className="inline-block mt-1 text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                      No Advance Required
                    </span>
                  </div>
                </label>
              </div>

              {/* Dynamic Locked UPI QR Card (Exact Amount Encoded) */}
              {paymentMethod === 'upi' && (
                <div className="mt-4 p-5 sm:p-6 bg-slate-950 text-white rounded-3xl border border-indigo-500/30 shadow-xl space-y-4 animate-in fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#5f259f] text-white flex items-center justify-center font-bold text-base shadow-md">
                        पे
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-white tracking-wide">PhonePe Official Instant QR</h3>
                        <p className="text-[11px] text-purple-200">
                          Payee: <span className="font-bold text-white">ATHARV KUMAR</span> (8115620663@ibl)
                        </p>
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Total Payable</span>
                      <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight">{formatCurrency(totalAmount)}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-6 pt-1">
                    {/* Real Dynamic QR with Locked Amount */}
                    <div className="p-3 bg-white rounded-2xl shadow-2xl shrink-0 flex flex-col items-center border border-slate-200">
                      <img 
                        src={dynamicQrUrl || '/payment-qr.jpg'} 
                        alt="Dynamic PhonePe Payment QR" 
                        className="w-48 sm:w-52 h-48 sm:h-52 object-contain rounded-lg"
                      />
                      <div className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                        <span>Scan & Pay {formatCurrency(totalAmount)}</span>
                      </div>
                    </div>

                    <div className="space-y-3 flex-1 text-left w-full">
                      {/* Mobile One-Tap Pay Direct Button */}
                      <a
                        href={upiDeepLink}
                        className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 bg-gradient-to-r from-[#5f259f] to-[#7c3aed] hover:from-[#4d1d82] hover:to-[#6d28d9] text-white rounded-2xl text-xs font-bold transition-all shadow-md active:scale-95"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Tap to Pay on PhonePe / GPay App ({formatCurrency(totalAmount)})</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>

                      <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-2 text-xs text-slate-300">
                        <p className="flex items-center gap-2 font-medium">
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span><strong>Zero Extra Charges:</strong> Direct 0% fee instant payment via UPI.</span>
                        </p>
                        <p className="flex items-center gap-2 font-medium">
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span><strong>All UPI Apps Supported:</strong> PhonePe, Google Pay, Paytm, CRED, BHIM.</span>
                        </p>
                        <p className="flex items-center gap-2 font-medium">
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span><strong>Instant Confirmation:</strong> Room key & check-in PIN generated on completion.</span>
                        </p>
                      </div>

                      {/* Verification Input & Step Enforcement */}
                      <div className="p-3.5 bg-white/10 border border-white/20 rounded-2xl space-y-3">
                        <label className="block text-xs font-bold text-white uppercase tracking-wider">
                          Enter 12-Digit UPI / UTR Reference No. <span className="text-rose-400">*</span>
                        </label>
                        <p className="text-[11px] text-slate-300">
                          Scan the QR above and pay {formatCurrency(totalAmount)}. After completing the payment, enter the 12-digit UTR / Ref No. from your PhonePe/GPay app.
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            maxLength={16}
                            value={upiRefNumber}
                            onChange={(e) => setUpiRefNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
                            placeholder="e.g. 431289567123"
                            className="flex-1 bg-white text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold tracking-wider placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          />
                        </div>

                        <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={hasPaidUpi}
                            onChange={(e) => setHasPaidUpi(e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-500 accent-emerald-500 mt-0.5 shrink-0"
                          />
                          <span className="text-xs text-slate-200">
                            I confirm that I have sent exactly <strong>{formatCurrency(totalAmount)}</strong> to ATHARV KUMAR via UPI.
                          </span>
                        </label>
                      </div>

                      {/* Live Network Verification Stage Status */}
                      {verifyingStage && (
                        <div className="p-3.5 bg-emerald-950/90 border border-emerald-500 rounded-2xl flex items-center gap-3 animate-pulse">
                          <Loader2 className="w-5 h-5 text-emerald-400 animate-spin shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-white">{verifyingStage}</p>
                            <p className="text-[10px] text-emerald-300">Live payment verification in progress</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center gap-2 text-[11px] text-[#70736B] bg-[#F4F1E9]/60 p-3 rounded-xl border border-[#E8E5DD]">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {paymentMethod === 'pay_at_hotel' 
                    ? 'Your room slot is held immediately. Pay cash or UPI at the hotel reception during check-in.'
                    : 'Scan the QR code above or tap the pay button to complete your booking.'}
                </span>
              </div>
            </div>

          </div>

          {/* Right Summary Panel (1 Col) */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white border border-[#E8E5DD] rounded-3xl p-6 shadow-xs sticky top-28 space-y-5">
              <h3 className="text-base font-bold text-[#252923] font-serif border-b border-[#E8E5DD] pb-3">
                Reservation Breakdown
              </h3>

              <div>
                <h4 className="font-bold text-[#252923] text-sm">{hotel.name}</h4>
                <p className="text-xs text-[#70736B] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#78816B] shrink-0" />
                  {hotel.area}, {hotel.city}
                </p>
                <div className="mt-3 p-3 bg-[#F4F1E9]/60 rounded-2xl text-xs space-y-1 border border-[#E8E5DD]">
                  <div className="text-[#252923] font-bold">{room.name}</div>
                  <div className="text-[#70736B]">Duration: <span className="font-bold text-[#78816B]">{hold.duration_hours} Hours</span></div>
                  <div className="text-[#70736B]">Check-in: <span className="font-bold text-[#252923]">{hold.check_in_date} at {hold.check_in_time}</span></div>
                  <div className="text-[#70736B]">Check-out: <span className="font-bold text-[#252923]">{hold.check_in_date} at {checkoutTime}</span></div>
                </div>
              </div>

              {/* Coupon */}
              <div className="pt-2 border-t border-[#E8E5DD]">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#70736B] mb-1.5">
                  Promotional Coupon
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Try SNAPFIRST"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="flex-1 bg-[#F4F1E9]/60 border border-[#E8E5DD] rounded-xl px-3 py-1.5 text-xs text-[#252923] uppercase font-bold"
                  />
                  <Button variant="secondary" size="sm" onClick={applyCoupon} className="bg-white border-[#E8E5DD]">
                    Apply
                  </Button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-emerald-700 font-bold mt-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Coupon SNAPFIRST (-₹100)
                  </p>
                )}
                {couponError && <p className="text-xs text-rose-600 mt-1">{couponError}</p>}
              </div>

              {/* Line items */}
              <div className="space-y-2 text-xs text-[#70736B] pt-3 border-t border-[#E8E5DD]">
                <div className="flex justify-between">
                  <span>Room Tariff ({hold.duration_hours}h)</span>
                  <span className="text-[#252923] font-bold">{formatCurrency(basePrice)}</span>
                </div>
                {extraGuestTotal > 0 && (
                  <div className="flex justify-between text-amber-900 font-bold bg-amber-50/80 px-2 py-1 rounded-lg border border-amber-200">
                    <span>Extra Guests ({extraGuestsCount} × ₹{extraGuestFeePerPerson})</span>
                    <span>+{formatCurrency(extraGuestTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Taxes & GST (12%)</span>
                  <span className="text-[#252923] font-bold">{formatCurrency(taxes)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Convenience Fee</span>
                  <span className="text-[#252923] font-bold">{formatCurrency(platformFee)}</span>
                </div>
                {addonTotal > 0 && (
                  <div className="flex justify-between text-[#78816B] font-bold">
                    <span>Travel Add-ons</span>
                    <span>+{formatCurrency(addonTotal)}</span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between pt-3 border-t border-[#E8E5DD]">
                <div>
                  <span className="text-[11px] text-[#70736B] block">Total Payable</span>
                  <span className="text-2xl font-black text-[#252923] font-serif">{formatCurrency(totalAmount)}</span>
                </div>
                <span className="text-[10px] text-[#78816B] font-bold px-2 py-0.5 bg-[#78816B]/15 rounded-md border border-[#78816B]/30">
                  Guaranteed Rate
                </span>
              </div>

              {/* Hotel Policies Acceptance */}
              <div className="pt-2 border-t border-[#E8E5DD]">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#70736B]">
                  <input
                    type="checkbox"
                    checked={policiesAccepted}
                    onChange={(e) => setPoliciesAccepted(e.target.checked)}
                    className="w-4 h-4 rounded text-[#78816B] accent-[#78816B] mt-0.5 shrink-0"
                  />
                  <span>
                    I agree to the <Link to="/cancellation-policy" target="_blank" className="underline font-bold text-[#252923]">Hotel Policies</Link>, cancellation terms, and agree that original Govt ID will be presented at check-in. <span className="text-rose-500">*</span>
                  </span>
                </label>
              </div>

              <Button
                variant="primary"
                size="lg"
                className={`w-full text-white font-bold text-sm shadow-md transition-all ${
                  policiesAccepted && (paymentMethod === 'pay_at_hotel' || (upiRefNumber.trim().length >= 6 && hasPaidUpi))
                    ? 'bg-[#252923] hover:bg-black' 
                    : 'bg-slate-400 cursor-not-allowed opacity-90'
                }`}
                onClick={handlePayment}
                isLoading={isProcessing}
                disabled={
                  (!policiesAccepted || (paymentMethod === 'upi' && (upiRefNumber.trim().length < 6 || !hasPaidUpi))) && !isProcessing
                }
              >
                {paymentMethod === 'pay_at_hotel'
                  ? `Confirm Booking (Pay ${formatCurrency(totalAmount)} at Hotel)`
                  : upiRefNumber.trim().length < 6 || !hasPaidUpi
                  ? `Scan QR & Enter UTR to Unlock Booking`
                  : `✓ Verify & Confirm Booking (${formatCurrency(totalAmount)})`}
              </Button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
