import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Eye, EyeOff, Lock, Mail, AlertCircle, 
  User, Building2, CheckCircle2, KeyRound, ShieldCheck, RefreshCw, Shield 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { authService } from '@/services/authService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'admin' 
    ? 'admin' 
    : (searchParams.get('role') === 'host' ? 'host' : 'customer');

  const { loginUser, setCurrentUser, registeredUsers } = useAppStore();

  const [role, setRole] = useState<'customer' | 'host' | 'admin'>(initialRole);
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('otp');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [accountNotFound, setAccountNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRoleTabChange = (newRole: 'customer' | 'host' | 'admin') => {
    setRole(newRole);
    setError(null);
    setAccountNotFound(false);
    setOtpMessage(null);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAccountNotFound(false);
    setOtpMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsSendingOtp(true);

    // Check if account already exists
    const exists = await authService.checkAccountExists(cleanEmail);
    if (!exists) {
      setIsSendingOtp(false);
      setAccountNotFound(true);
      setError('Your account does not exist. Please create an account first.');
      return;
    }

    const res = await authService.sendEmailOtp(email);
    setIsSendingOtp(false);
    if (res.success) {
      setOtpSent(true);
      setOtpMessage(res.message);
      setOtpCode(''); // Clean field waiting for real OTP from Gmail
    } else {
      setError(res.error || 'Failed to send OTP.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const res = await authService.verifyEmailOtp(email, otpCode, role);
    setIsLoading(false);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      if (role === 'admin' || res.user.role === 'admin' || email.toLowerCase().includes('admin')) {
        navigate('/admin');
      } else if (role === 'host') {
        navigate('/host/dashboard');
      } else {
        navigate('/search');
      }
    } else {
      setError(res.error || 'Invalid OTP code.');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAccountNotFound(false);
    setIsLoading(true);

    setTimeout(() => {
      const res = loginUser(email, password, role);
      if (res.success) {
        if (role === 'admin' || email.toLowerCase().includes('admin')) {
          navigate('/admin');
        } else if (role === 'host') {
          navigate('/host/dashboard');
        } else {
          navigate('/search');
        }
      } else {
        if (res.notFound) {
          setAccountNotFound(true);
          setError('Your account does not exist. Please create an account first.');
        } else {
          setError(res.error || 'Invalid email or password. Please try again.');
        }
      }
      setIsLoading(false);
    }, 400);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-3 mb-6">
          <img src="/logo.jpg" alt="SnapSlot" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-200 shadow-md" />
          <span className="text-2xl font-black tracking-tight text-slate-900">
            SNAP<span className="text-blue-600">SLOT</span>
          </span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Sign in to your account</h2>
        <p className="mt-2 text-xs text-slate-600 font-medium">
          New to SnapSlot?{' '}
          <Link to={`/register?role=${role}`} className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-slate-200 py-8 px-6 sm:rounded-3xl sm:px-10 shadow-xl space-y-6">
          
          {/* ── TWO LOGIN ROLES: CUSTOMER vs HOTEL PARTNER ── */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => handleRoleTabChange('customer')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                role === 'customer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-blue-600" />
              <span>Customer</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleTabChange('host')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                role === 'host'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Hotel Partner</span>
            </button>
          </div>

          {/* ── AUTH METHOD TOGGLE: EMAIL OTP vs PASSWORD ── */}
          <div className="flex border border-slate-200 rounded-xl p-1 bg-slate-50 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setAuthMethod('otp'); setError(null); }}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                authMethod === 'otp'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Email OTP (Fast & Free)</span>
            </button>
            <button
              type="button"
              onClick={() => { setAuthMethod('password'); setError(null); }}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                authMethod === 'password'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Password</span>
            </button>
          </div>

          {accountNotFound && (
            <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl text-amber-950 text-xs font-medium space-y-2.5 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Account Not Found</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                No account exists with <strong>{email}</strong>. Please create your account first to continue.
              </p>
              <Link
                to={`/register?role=${role}&email=${encodeURIComponent(email)}`}
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <span>Create New Account Now →</span>
              </Link>
            </div>
          )}

          {error && !accountNotFound && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {otpMessage && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{otpMessage}</span>
            </div>
          )}

          {/* ── METHOD 1: EMAIL OTP FLOW ── */}
          {authMethod === 'otp' ? (
            !otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Your Registered Email
                  </label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={role === 'customer' ? 'name@example.com' : 'partner@hotel.com'}
                    icon={<Mail className="w-4 h-4" />}
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    A 6-digit one-time verification passcode will be sent directly to your email inbox.
                  </p>
                </div>

                <Button 
                  type="submit" 
                  variant="primary" 
                  size="lg" 
                  className="w-full font-bold shadow-md" 
                  isLoading={isSendingOtp}
                >
                  Send 6-Digit OTP
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4 animate-in fade-in">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">
                      Enter 6-Digit Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="text-xs font-semibold text-blue-600 hover:underline"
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
                  size="lg" 
                  className="w-full font-bold shadow-md" 
                  isLoading={isLoading}
                >
                  Verify Code & Sign In
                </Button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={isSendingOtp}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5 mx-auto"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSendingOtp ? 'animate-spin' : ''}`} />
                    <span>Resend Code</span>
                  </button>
                </div>
              </form>
            )
          ) : (
            /* ── METHOD 2: TRADITIONAL PASSWORD FLOW ── */
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  {role === 'customer' ? 'Customer Email' : 'Hotel Partner Email'}
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={role === 'customer' ? 'customer@example.com' : 'partner@hotel.com'}
                  icon={<Mail className="w-4 h-4" />}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase">
                    Password
                  </label>
                  <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Password reset link sent to ' + email); }} className="text-xs font-semibold text-blue-600 hover:underline">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    icon={<Lock className="w-4 h-4" />}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span>Keep me signed in</span>
                </label>
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full font-bold shadow-md" isLoading={isLoading}>
                Sign In as {role === 'customer' ? 'Customer' : 'Hotel Partner'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
