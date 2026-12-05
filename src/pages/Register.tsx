import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SignUpButton, useUser } from '@clerk/react';
import { User, Building2, Sparkles, ArrowRight, ShieldCheck, Clock, CreditCard } from 'lucide-react';
import { getResumePath, useAppStore } from '@/services/store';
import { INITIAL_PROFILES } from '@/lib/supabase';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'host' ? 'host' : 'customer';

  const [role, setRole] = useState<'customer' | 'host'>(initialRole);
  const { isSignedIn, user } = useUser();
  const { currentUser, registeredUsers, setCurrentUser } = useAppStore();

  useEffect(() => {
    try {
      window.sessionStorage.setItem('snapslot_intended_role', role);
    } catch {
      // ignore storage errors
    }
  }, [role]);

  useEffect(() => {
    if (isSignedIn && user && currentUser) {
      const path = getResumePath(currentUser.id, currentUser.role || 'customer');
      navigate(path, { replace: true });
    }
  }, [isSignedIn, user, currentUser, navigate]);

  const handleQuickDemo = (demoRole: 'customer' | 'host') => {
    const id = demoRole === 'host' ? 'usr-host-001' : 'usr-customer-001';
    const profile =
      registeredUsers.find(u => u.id === id) ||
      INITIAL_PROFILES.find(u => u.id === id)!;
    setCurrentUser({ ...profile, role: demoRole, is_demo: true });
    navigate(demoRole === 'host' ? '/host/dashboard' : '/search', { replace: true });
  };

  const fallbackRedirect = role === 'host' ? '/host/dashboard' : '/search';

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
              <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                Free Account · Instant Booking
              </span>
              <h1 className="text-2xl sm:text-3xl font-black leading-tight">
                Join India&apos;s smart hourly stay platform.
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Book hourly hotel rooms, PG stays, study cabins, or partner with us to list your property.
              </p>
            </div>

            <div className="space-y-3 pt-2 text-xs text-slate-200">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>100% Safe, Couple-Friendly &amp; Local ID Accepted</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Book 3h, 6h, 12h or 24h Flexible Slots</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Pay at Hotel Available on Verified Stays</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Zero Registration Fee</span>
            <Link to="/" className="text-blue-300 hover:text-white font-semibold">
              ← Back to Home
            </Link>
          </div>
        </div>

        {/* ── RIGHT PANEL: CLEAN DEMO + CONTINUE WITH GOOGLE ── */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Create your account</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Already registered?{' '}
                <Link to={`/login?role=${role}`} className="font-bold text-blue-600 hover:underline">
                  Sign in here
                </Link>
              </p>
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-xl text-[11px] font-bold self-start">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  role === 'customer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => setRole('host')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  role === 'host' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                List Hotel
              </button>
            </div>
          </div>

          {/* 1-Tap Demo */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Instant 1-Tap Demo (No Sign Up Needed)
            </span>

            <button
              type="button"
              onClick={() => handleQuickDemo(role)}
              className="w-full text-left p-4 rounded-2xl bg-[#0F172A] hover:bg-slate-800 text-white shadow-md transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  {role === 'host' ? (
                    <Building2 className="w-5 h-5 text-emerald-300" />
                  ) : (
                    <User className="w-5 h-5 text-blue-300" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-extrabold">
                    {role === 'host' ? 'Hotel Partner Demo' : 'Customer Demo'}
                  </p>
                  <p className="text-xs text-slate-300">
                    {role === 'host' ? 'rajesh.heritage@gmail.com' : 'aditya.verma@gmail.com'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-xs font-bold shrink-0 group-hover:bg-blue-500">
                Enter <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Or</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <SignUpButton
            mode="modal"
            forceRedirectUrl={fallbackRedirect}
            signInForceRedirectUrl={fallbackRedirect}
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
          </SignUpButton>
        </div>
      </div>
    </div>
  );
};
