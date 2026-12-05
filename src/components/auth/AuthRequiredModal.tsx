import React, { useEffect } from 'react';
import { Lock, X, Sparkles, User, ArrowRight } from 'lucide-react';
import { SignInButton, useUser } from '@clerk/react';
import { useAppStore } from '@/services/store';
import { INITIAL_PROFILES } from '@/lib/supabase';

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
  subtitle = "Tap 1-Click Demo Customer for instant booking, or continue with Google."
}) => {
  const { currentUser, registeredUsers, setCurrentUser } = useAppStore();
  const { isSignedIn, user } = useUser();

  useEffect(() => {
    if (isOpen && isSignedIn && user && currentUser) {
      onSuccess();
    }
  }, [isOpen, isSignedIn, user, currentUser, onSuccess]);

  if (!isOpen) return null;

  const handleInstantDemoLogin = () => {
    const demoCustomer =
      registeredUsers.find(u => u.id === 'usr-customer-001') ||
      INITIAL_PROFILES.find(u => u.id === 'usr-customer-001')!;
    setCurrentUser({ ...demoCustomer, role: 'customer', is_demo: true });
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 sm:p-7 z-10 my-8 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-1.5 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2 shadow-xs border border-blue-100">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-bold font-serif text-slate-900">{title}</h3>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">{subtitle}</p>
        </div>

        <div className="space-y-3">
          {/* 1-Tap Demo ID for instant booking flow */}
          <button
            type="button"
            onClick={handleInstantDemoLogin}
            className="w-full p-4 rounded-2xl bg-[#0F172A] hover:bg-slate-800 text-white flex items-center justify-between gap-3 transition-all shadow-md"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-blue-300" />
              </div>
              <div>
                <p className="text-xs font-extrabold">1-Click Demo Customer</p>
                <p className="text-[11px] text-slate-300">Aditya Verma · Instant Booking</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0 text-blue-300" />
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Or</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <SignInButton mode="modal">
            <button
              type="button"
              className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2"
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
        </div>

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
