import React, { useState } from 'react';
import { 
  Lock, Mail, User, ShieldCheck, ArrowRight, X, Sparkles, AlertCircle 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { authService } from '@/services/authService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export interface AuthRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  subtitle?: string;
}

export const AuthRequiredModal: React.FC<AuthRequiredModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = "Sign in to Complete Your Booking",
  subtitle = "Please log in or create an account to lock this room slot and generate your SecurePass."
}) => {
  const { setCurrentUser, registeredUsers } = useAppStore();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  if (!isOpen) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOtpMessage(null);
    setIsSendingOtp(true);

    const res = await authService.sendEmailOtp(loginEmail);
    setIsSendingOtp(false);
    if (res.success) {
      setOtpSent(true);
      setOtpMessage(res.message);
      if (res.devOtp) {
        setOtpCode(res.devOtp);
      }
    } else {
      setError(res.error || 'Failed to send OTP.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsVerifying(true);

    const res = await authService.verifyEmailOtp(loginEmail, otpCode, 'customer');
    setIsVerifying(false);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      onSuccess();
    } else {
      setError(res.error || 'Invalid verification code.');
    }
  };

  const handleQuickRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!regName.trim() || !regEmail.trim() || !regPhone.trim()) {
      setError('Please fill in your name, email, and mobile number.');
      return;
    }

    const existing = registeredUsers.find(u => u.email.toLowerCase() === regEmail.trim().toLowerCase());
    if (existing) {
      setError('An account with this email already exists. Please log in instead.');
      setTab('login');
      setLoginEmail(regEmail.trim());
      return;
    }

    setIsRegistering(true);
    setTimeout(() => {
      const newProfile = {
        id: 'usr-' + Math.random().toString(36).substring(2, 9),
        email: regEmail.trim().toLowerCase(),
        full_name: regName.trim(),
        phone: regPhone.trim(),
        role: 'customer' as const,
        city: 'Lucknow',
        wallet_balance: 100, // Welcome bonus coins
        id_verified: false,
        created_at: new Date().toISOString()
      };

      setCurrentUser(newProfile);
      setIsRegistering(false);
      onSuccess();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 sm:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center space-y-1.5 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2 shadow-xs border border-blue-100">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold font-serif text-slate-900">
            {title}
          </h3>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Tab Switcher: Login vs Create Account */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(null); }}
            className={`py-2 text-xs font-bold rounded-xl transition-all ${
              tab === 'login' 
                ? 'bg-white text-slate-900 shadow-xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(null); }}
            className={`py-2 text-xs font-bold rounded-xl transition-all ${
              tab === 'register' 
                ? 'bg-white text-slate-900 shadow-xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* ── TAB 1: QUICK LOGIN (EMAIL OTP) ── */}
        {tab === 'login' && (
          <div>
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Registered Email
                  </label>
                  <Input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    icon={<Mail className="w-4 h-4" />}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    A 6-digit one-time code will be dispatched to your inbox.
                  </p>
                </div>

                <Button 
                  type="submit" 
                  variant="primary" 
                  className="w-full font-bold shadow-sm py-2.5" 
                  isLoading={isSendingOtp}
                >
                  Send 6-Digit OTP
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {otpMessage && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium">
                    {otpMessage}
                  </div>
                )}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Enter 6-Digit OTP
                    </label>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Change Email
                    </button>
                  </div>
                  <Input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="text-center font-mono text-lg tracking-widest font-bold"
                    icon={<ShieldCheck className="w-4 h-4" />}
                  />
                </div>

                <Button 
                  type="submit" 
                  variant="primary" 
                  className="w-full font-bold shadow-sm py-2.5" 
                  isLoading={isVerifying}
                >
                  Verify & Continue Booking
                </Button>
              </form>
            )}
          </div>
        )}

        {/* ── TAB 2: INSTANT REGISTRATION ── */}
        {tab === 'register' && (
          <form onSubmit={handleQuickRegister} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <Input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                icon={<User className="w-4 h-4" />}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <Input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="rahul@example.com"
                icon={<Mail className="w-4 h-4" />}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Mobile Number
              </label>
              <Input
                type="tel"
                required
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="pt-1">
              <Button 
                type="submit" 
                variant="primary" 
                className="w-full font-bold shadow-sm py-2.5" 
                isLoading={isRegistering}
              >
                Create Account & Lock Room
              </Button>
            </div>
          </form>
        )}

        <div className="mt-4 pt-3 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Fast instant booking · Zero cancellation fees prior to check-in</span>
          </p>
        </div>

      </div>
    </div>
  );
};
