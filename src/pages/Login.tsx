import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Eye, EyeOff, Lock, Mail, AlertCircle, 
  User, Building2, CheckCircle2, ArrowRight 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'host' ? 'host' : 'customer';

  const { loginUser } = useAppStore();

  const [role, setRole] = useState<'customer' | 'host'>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRoleTabChange = (newRole: 'customer' | 'host') => {
    setRole(newRole);
    setError(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    setTimeout(() => {
      const res = loginUser(email, password, role);
      if (res.success) {
        if (role === 'host') {
          navigate('/host/dashboard');
        } else {
          navigate('/profile');
        }
      } else {
        setError(res.error || 'Invalid email or password. Please try again.');
      }
      setIsLoading(false);
    }, 700);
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
          
          {/* ── TWO LOGIN TABS: CUSTOMER vs LIST YOUR HOTEL ── */}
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
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>List Your Hotel</span>
            </button>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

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

          {/* Quick Demo Autofill Notice */}
          <div className="pt-4 border-t border-slate-100 text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Quick Test Credentials
            </span>
            <div className="flex flex-col gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setRole('customer');
                  setEmail('aditya.verma@gmail.com');
                  setPassword('password123');
                }}
                className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left flex items-center justify-between font-medium"
              >
                <div>
                  <span className="font-bold text-slate-900 block">Customer: Aditya Verma</span>
                  <span className="text-[11px] text-slate-500">aditya.verma@gmail.com</span>
                </div>
                <span className="text-xs font-bold text-blue-600">Autofill</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('host');
                  setEmail('rajesh.heritage@gmail.com');
                  setPassword('password123');
                }}
                className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left flex items-center justify-between font-medium"
              >
                <div>
                  <span className="font-bold text-slate-900 block">Hotel Partner: Rajesh Khanna</span>
                  <span className="text-[11px] text-slate-500">rajesh.heritage@gmail.com</span>
                </div>
                <span className="text-xs font-bold text-emerald-600">Autofill</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
