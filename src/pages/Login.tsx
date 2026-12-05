import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { SignInButton, useUser } from '@clerk/react';
import {
  User, Building2, Shield, Sparkles, ArrowRight,
  CheckCircle2, ShieldCheck, Clock, CreditCard, KeyRound
} from 'lucide-react';
import { getResumePath, useAppStore } from '@/services/store';
import { INITIAL_PROFILES } from '@/lib/supabase';
import { Profile } from '@/types';

const DEMO_PORTALS: Array<{
  id: string;
  role: 'customer' | 'host' | 'admin';
  label: string;
  subtitle: string;
  email: string;
  targetPath: string;
  badge: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'usr-customer-001',
    role: 'customer',
    label: 'Customer Demo',
    subtitle: 'Book rooms, use SnapCoins & raise live flags',
    email: 'aditya.verma@gmail.com',
    targetPath: '/search',
    badge: 'Guest',
    icon: User,
  },
  {
    id: 'usr-host-001',
    role: 'host',
    label: 'Hotel Partner Demo',
    subtitle: 'Manage listings, bookings & live guest alerts',
    email: 'rajesh.heritage@gmail.com',
    targetPath: '/host/dashboard',
    badge: 'Partner',
    icon: Building2,
  },
  {
    id: 'usr-admin-001',
    role: 'admin',
    label: 'Super Admin Demo',
    subtitle: 'Approve hotels, view ledger & platform ops',
    email: 'admin@snapslot.in',
    targetPath: '/admin/dashboard',
    badge: 'Admin',
    icon: Shield,
  },
];

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'admin'
    ? 'admin'
    : (searchParams.get('role') === 'host' ? 'host' : 'customer');

  const [selectedRole, setSelectedRole] = useState<'customer' | 'host' | 'admin'>(initialRole);
  const { isSignedIn, user } = useUser();
  const { currentUser, registeredUsers, setCurrentUser } = useAppStore();

  const fromPath = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    try {
      window.sessionStorage.setItem('snapslot_intended_role', selectedRole === 'host' ? 'host' : 'customer');
    } catch {
      // ignore storage errors
    }
  }, [selectedRole]);

  useEffect(() => {
    if (isSignedIn && user && currentUser) {
      const path = fromPath || getResumePath(currentUser.id, currentUser.role || 'customer');
      navigate(path, { replace: true });
    }
  }, [isSignedIn, user, currentUser, fromPath, navigate]);

  const handleDemoTap = (demo: typeof DEMO_PORTALS[number]) => {
    const matched =
      registeredUsers.find(u => u.id === demo.id || u.email.toLowerCase() === demo.email.toLowerCase()) ||
      INITIAL_PROFILES.find(u => u.id === demo.id) || {
        id: demo.id,
        email: demo.email,
        full_name: demo.label,
        phone: '+91 98765 43210',
        role: demo.role,
        city: 'Lucknow',
        wallet_balance: demo.role === 'admin' ? 5000 : 0,
        id_verified: true,
        created_at: new Date().toISOString(),
        is_demo: true,
      };

    const demoProfile: Profile = {
      ...matched,
      role: demo.role,
      is_demo: true,
    };

    setCurrentUser(demoProfile);

    if (fromPath && ((demo.role === 'host' && fromPath.startsWith('/host')) || (demo.role === 'admin' && fromPath.startsWith('/admin')) || demo.role === 'customer')) {
      navigate(fromPath, { replace: true });
    } else {
      navigate(demo.targetPath, { replace: true });
    }
  };

  const fallbackRedirect = selectedRole === 'host' ? '/host/dashboard' : selectedRole === 'admin' ? '/admin/dashboard' : '/search';
  const activeDemo = DEMO_PORTALS.find(d => d.role === selectedRole) || DEMO_PORTALS[0];

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">

        {/* ── LEFT PANEL: BREVISTAY-STYLE BRAND & TRUST ── */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white p-7 sm:p-9 flex flex-col justify-between space-y-8">
          <div className="space-y-6">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img src="/logo.jpg" alt="SnapSlot" className="w-10 h-10 rounded-xl object-cover ring-2 ring-white/20" />
              <span className="text-xl font-black tracking-tight">
                SNAP<span className="text-blue-400">SLOT</span>
              </span>
            </Link>

            <div className="space-y-2.5">
              <span className="inline-block px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[10px] font-bold uppercase tracking-wider">
                Hourly Hotel &amp; Space Bookings
              </span>
              <h1 className="text-2xl sm:text-3xl font-black leading-tight">
                Pay only for the hours you stay.
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Clean, safe, verified hourly hotels, PG stays, study cabins, and gaming studios across India.
              </p>
            </div>

            <div className="space-y-3 pt-2 text-xs text-slate-200">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>100% Couple-Friendly &amp; Local ID Accepted</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Flexible 3h, 6h, 12h &amp; 24h Check-in Slots</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Pay at Hotel &amp; SnapCoins Wallet Credits</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
            <span>24×7 Live Support</span>
            <Link to="/" className="text-blue-300 hover:text-white font-semibold">
              ← Back to Home
            </Link>
          </div>
        </div>

        {/* ── RIGHT PANEL: CLEAN, SIMPLE DEMO + CONTINUE WITH GOOGLE ── */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Sign in to SnapSlot</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose a 1-tap Demo account or continue with Google.
              </p>
            </div>

            {/* Clean Portal Role Tabs */}
            <div className="inline-flex p-1 bg-slate-100 rounded-xl text-[11px] font-bold self-start">
              <button
                type="button"
                onClick={() => setSelectedRole('customer')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedRole === 'customer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Guest
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('host')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedRole === 'host' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Partner
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('admin')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedRole === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin
              </button>
            </div>
          </div>

          {/* Single Clean Demo Button for Selected Role */}
          <button
            type="button"
            onClick={() => handleDemoTap(activeDemo)}
            className="w-full text-left p-4 rounded-2xl bg-[#0F172A] hover:bg-slate-800 text-white shadow-md transition-all flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <activeDemo.icon className="w-5 h-5 text-blue-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold truncate">{activeDemo.label}</span>
                  {currentUser?.id === activeDemo.id && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-300 truncate">{activeDemo.subtitle}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-xs font-bold shrink-0 group-hover:bg-blue-500">
              Enter <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Or</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          {selectedRole === 'admin' ? (
            <Link
              to="/snapslot-master-hq"
              className="w-full py-3 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4 text-rose-600" />
              <span>Open Super Admin PIN Console (PIN: 8899)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <div className="space-y-3">
              <SignInButton
                mode="modal"
                forceRedirectUrl={fallbackRedirect}
                signUpForceRedirectUrl={fallbackRedirect}
              >
                <button
                  type="button"
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span>Continue with Google / Email</span>
                </button>
              </SignInButton>

              <p className="text-center text-xs text-slate-500">
                New to SnapSlot?{' '}
                <Link to={`/register?role=${selectedRole}`} className="font-bold text-blue-600 hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
