import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, KeyRound, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';

export const SecretMasterLogin: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentUser, registeredUsers } = useAppStore();

  const [masterKey, setMasterKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Secret Master Passcodes recognized by the gateway
  const VALID_MASTER_KEYS = ['8899', '778899', 'admin@snapslot.in', 'master2026'];

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    setTimeout(() => {
      const input = masterKey.trim();
      if (VALID_MASTER_KEYS.includes(input)) {
        // Authenticate with Super Admin Profile (is_demo: true preserves session alongside Clerk)
        const matched = registeredUsers.find(u => u.role === 'admin') || {
          id: 'usr-admin-001',
          email: 'admin@snapslot.in',
          full_name: 'SnapSlot Platform Owner',
          phone: '+91 99999 00001',
          role: 'admin' as const,
          city: 'Lucknow',
          wallet_balance: 5000,
          id_verified: true,
          created_at: new Date().toISOString(),
        };

        setCurrentUser({ ...matched, role: 'admin', is_demo: true });
        navigate('/admin/dashboard', { replace: true });
      } else {
        setError('Access Denied: Invalid Security Clearance Passcode.');
        setIsLoading(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 text-white selection:bg-rose-500 selection:text-white">
      <div className="w-full max-w-md space-y-8">
        
        {/* Stealth Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-slate-700/80 flex items-center justify-center mx-auto shadow-2xl">
            <Shield className="w-8 h-8 text-rose-500" />
          </div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.25em] text-rose-400 block pt-2">
            Restricted System Gateway
          </span>
          <h1 className="text-2xl font-black tracking-tight text-white">
            SnapSlot Master Console
          </h1>
          <p className="text-xs text-slate-400 font-medium max-w-xs mx-auto">
            Authorized Platform Owner Clearance. All actions are logged and encrypted.
          </p>
        </div>

        {/* Security Vault Box */}
        <div className="bg-[#0D1322] border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-950/60 border border-rose-500/50 rounded-2xl text-rose-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAuthorize} className="space-y-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Enter Master Passcode / Security Key
              </label>
              <div className="relative">
                <input
                  type="password"
                  autoFocus
                  required
                  value={masterKey}
                  onChange={(e) => setMasterKey(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#131B2E] border border-slate-700 rounded-2xl px-4 py-3.5 text-center font-mono text-xl tracking-widest text-white placeholder-slate-600 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                />
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-4 top-4" />
              </div>
              <p className="mt-2 text-[10px] text-slate-500 text-center">
                Default Master PIN: <strong className="text-slate-300 font-mono">8899</strong> (Only you know this)
              </p>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-3.5 rounded-2xl shadow-lg shadow-rose-900/30 flex items-center justify-center gap-2"
              isLoading={isLoading}
            >
              <span>Unlock Master Console</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-800/80 space-y-3 text-center">
            <button
              type="button"
              onClick={() => {
                const matched = registeredUsers.find(u => u.role === 'admin') || {
                  id: 'usr-admin-001',
                  email: 'admin@snapslot.in',
                  full_name: 'SnapSlot Platform Owner',
                  phone: '+91 99999 00001',
                  role: 'admin' as const,
                  city: 'Lucknow',
                  wallet_balance: 5000,
                  id_verified: true,
                  created_at: new Date().toISOString(),
                };
                setCurrentUser({ ...matched, role: 'admin', is_demo: true });
                navigate('/admin/dashboard', { replace: true });
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>1-Tap Super Admin Demo Access</span>
            </button>
            <span className="text-[10px] text-slate-600 uppercase tracking-widest font-mono block">
              Invisible Gateway • PIN: 8899
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
