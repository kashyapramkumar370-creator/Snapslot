import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck, Clock, MapPin, AlertCircle,
  CheckCircle2, Lock, Luggage, Sparkles, Coffee, Building2, Coins, ChevronDown, ChevronUp
} from 'lucide-react';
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
  const [guestDetailsEdited, setGuestDetailsEdited] = useState(false);
  const [adultsCount, setAdultsCount] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [specialRequest, setSpecialRequest] = useState('');
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'pay_at_hotel' | 'wallet_credits'>('pay_at_hotel');

  // Wallet credits toggle
  const [useWalletCredits, setUseWalletCredits] = useState(false);
  const [walletCreditsInput, setWalletCreditsInput] = useState<number>(0);

  // Optional add-ons
  const [includeLuggageAddon, setIncludeLuggageAddon] = useState(false);
  const [includeGroomingKit, setIncludeGroomingKit] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600);

  const walletBalance = currentUser?.wallet_balance || 0;

  useEffect(() => {
    if (!currentUser || guestDetailsEdited) return;
    setGuestName(currentUser.full_name || '');
    setGuestEmail(currentUser.email || '');
    setGuestPhone(currentUser.phone || '');
  }, [currentUser?.id, currentUser?.full_name, currentUser?.email, currentUser?.phone, guestDetailsEdited]);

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
  
  // Extra guest charge beyond 1 adult
  const extraGuestsCount = Math.max(0, (adultsCount + childrenCount) - 1);
  const extraGuestFeePerPerson = room.extra_guest_charge || 300;
  const extraGuestTotal = extraGuestsCount * extraGuestFeePerPerson;

  const roomSubtotal = basePrice + extraGuestTotal;
  const taxes = Math.round(roomSubtotal * 0.12);
  const platformFee = 49;
  const addonTotal = (includeLuggageAddon ? 79 : 0) + (includeGroomingKit ? 49 : 0);
  const couponDiscount = appliedCoupon === 'SNAPFIRST' ? 100 : 0;
  const preWalletTotal = roomSubtotal + taxes + platformFee + addonTotal - couponDiscount;

  // Wallet: cap at 50% of pre-wallet total or available balance
  const maxWalletUsable = Math.min(walletBalance, Math.floor(preWalletTotal * 0.5));
  const walletDeduction = useWalletCredits
    ? Math.min(walletCreditsInput || walletBalance, maxWalletUsable)
    : 0;
  const totalAmount = Math.max(0, preWalletTotal - walletDeduction);
  const isFullyPaidByWallet = walletDeduction >= preWalletTotal;

  const checkoutTime = calculateCheckoutTime(hold.check_in_time, hold.duration_hours);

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

    // Check wallet-only: needs sufficient balance
    if (isFullyPaidByWallet && walletBalance < preWalletTotal) {
      setErrorMessage('Insufficient SnapCoins balance for full payment.');
      return;
    }

    // If not fully wallet-paid and not pay-at-hotel, block
    if (!isFullyPaidByWallet && paymentMethod === 'wallet_credits') {
      setErrorMessage('Insufficient balance for wallet-only payment. Add more SnapCoins or choose Pay at Hotel.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      await new Promise(r => setTimeout(r, 250));

      const payId = isFullyPaidByWallet ? 'wallet_credits' : 'pay_at_hotel_demo';

      const result = confirmBooking({
        holdId: hold.id,
        guestName,
        guestEmail,
        guestPhone,
        adultsCount,
        childrenCount,
        specialRequest: specialRequest.trim() || undefined,
        couponCode: appliedCoupon || undefined,
        paymentId: payId,
        useWalletCredits,
        walletCreditsToUse: walletDeduction,
      });

      if (!result.success || !result.booking) {
        setErrorMessage(result.error || 'Booking verification failed.');
        setIsProcessing(false);
        return;
      }

      navigate(`/confirmation/${result.booking.id}`);
    } catch (e) {
      setErrorMessage('Could not create the reservation. Please retry.');
      setIsProcessing(false);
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
                    onChange={(e) => { setGuestDetailsEdited(true); setGuestName(e.target.value); }}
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
                    onChange={(e) => { setGuestDetailsEdited(true); setGuestPhone(e.target.value); }}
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
                    onChange={(e) => { setGuestDetailsEdited(true); setGuestEmail(e.target.value); }}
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
                      <span className="text-xs font-bold text-[#252923] block">Freshen-up Dental &amp; Shower Kit (+₹49)</span>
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

            {/* ── SNAPCOINS / WALLET CREDITS SECTION ── */}
            {walletBalance > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="text-sm font-extrabold text-amber-900">Use SnapCoins (Wallet Credits)</p>
                      <p className="text-[11px] text-amber-700">
                        You have <span className="font-black">{walletBalance} Coins = {formatCurrency(walletBalance)}</span>. Use up to 50% of bill.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUseWalletCredits(!useWalletCredits);
                      if (!useWalletCredits) setWalletCreditsInput(maxWalletUsable);
                      else setWalletCreditsInput(0);
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none ${
                      useWalletCredits ? 'bg-amber-500' : 'bg-slate-200'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform ${
                      useWalletCredits ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>

                {useWalletCredits && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-amber-900 w-36 shrink-0">
                        Coins to use:
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={maxWalletUsable}
                        value={walletCreditsInput}
                        onChange={(e) => setWalletCreditsInput(Math.min(Number(e.target.value), maxWalletUsable))}
                        className="flex-1 bg-white border border-amber-300 rounded-xl px-3 py-1.5 text-xs font-bold text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                      />
                      <button
                        type="button"
                        onClick={() => setWalletCreditsInput(maxWalletUsable)}
                        className="text-[11px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1.5 rounded-lg border border-amber-300 whitespace-nowrap"
                      >
                        Use Max ({maxWalletUsable})
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs text-amber-800 bg-amber-100/80 px-3 py-2 rounded-xl border border-amber-200">
                      <span className="font-bold">Wallet discount applied:</span>
                      <span className="font-black text-emerald-700">-{formatCurrency(walletDeduction)}</span>
                    </div>
                    {isFullyPaidByWallet && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        Fully paid by SnapCoins — no payment at hotel needed!
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Payment Method */}
            <div className="bg-white border border-[#E8E5DD] rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#252923] font-serif">Payment Options</h2>
                  <p className="text-xs text-[#70736B] font-medium">
                    Choose how you want to pay for your stay.
                  </p>
                </div>
                {!isFullyPaidByWallet && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    Pay at property · unpaid
                  </span>
                )}
                {isFullyPaidByWallet && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Paid via SnapCoins ✓
                  </span>
                )}
              </div>

              {isFullyPaidByWallet ? (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-start gap-3">
                  <Coins className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-extrabold text-emerald-900">SnapCoins — Instant Payment</p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      {walletDeduction} coins will be deducted from your wallet. No payment required at hotel.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Online payment - disabled */}
                  <div
                    aria-disabled="true"
                    className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-100/70 opacity-70"
                  >
                    <input type="radio" checked={false} disabled readOnly className="mt-1 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-600">Online payment temporarily unavailable</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">UPI will return after server-side payment verification is configured.</p>
                    </div>
                  </div>

                  {/* Pay at Hotel */}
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
              )}

              <div className="pt-2 flex items-center gap-2 text-[11px] text-[#70736B] bg-[#F4F1E9]/60 p-3 rounded-xl border border-[#E8E5DD]">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {isFullyPaidByWallet
                    ? 'Fully paid via SnapCoins. Your booking is confirmed instantly with zero payment at hotel.'
                    : 'This demo reservation is unpaid. Pay at the property only if the venue confirms that option.'}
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
                  <span>Taxes &amp; GST (12%)</span>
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
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(couponDiscount)}</span>
                  </div>
                )}
                {walletDeduction > 0 && (
                  <div className="flex justify-between text-amber-700 font-bold bg-amber-50/80 px-2 py-1 rounded-lg border border-amber-100">
                    <span className="flex items-center gap-1"><Coins className="w-3 h-3" />SnapCoins Used</span>
                    <span>-{formatCurrency(walletDeduction)}</span>
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between pt-3 border-t border-[#E8E5DD]">
                <div>
                  <span className="text-[11px] text-[#70736B] block">Total Payable</span>
                  <span className="text-2xl font-black text-[#252923] font-serif">{formatCurrency(totalAmount)}</span>
                  {isFullyPaidByWallet && (
                    <span className="text-[11px] text-emerald-700 font-bold block">via SnapCoins</span>
                  )}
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
                  policiesAccepted
                    ? 'bg-[#252923] hover:bg-black' 
                    : 'bg-slate-400 cursor-not-allowed opacity-90'
                }`}
                onClick={handlePayment}
                isLoading={isProcessing}
                disabled={!policiesAccepted && !isProcessing}
              >
                {isFullyPaidByWallet
                  ? `Confirm Booking · Paid via ${walletDeduction} Coins`
                  : `Reserve now · Pay ${formatCurrency(totalAmount)} at property`}
              </Button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
