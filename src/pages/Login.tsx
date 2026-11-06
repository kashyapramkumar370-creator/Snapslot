import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Building2, Fingerprint, Mail, PlayCircle, ShieldCheck, User } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { authService } from '@/services/authService';
import { isWebAuthnSupported } from '@/services/passkeyAuth';
import { DEMO_CUSTOMER, DEMO_HOTEL_PARTNER } from '@/services/demoAccounts';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'host' ? 'host' : 'customer';
  const { setCurrentUser } = useAppStore();
  const [role, setRole] = useState<'customer' | 'host'>(initialRole);
  const [email, setEmail] = useState((location.state as any)?.email || '');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>((location.state as any)?.authMessage || null);
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const passkeySupported = isWebAuthnSupported();

  const destinationFor = (user: { role: string }) => user.role === 'admin' ? '/admin/dashboard'
    : user.role === 'staff' ? '/staff/dashboard'
    : user.role === 'host' ? '/host/dashboard'
    : searchParams.get('next') === '/security/dashboard' ? '/security/dashboard'
    : role === 'host' ? '/become-a-partner' : '/search';

  const handlePasskeyLogin = async () => {
    setError(null); setNotice(null); setIsLoading(true); setIsScanning(true);
    const result = await authService.signInWithPasskey();
    setIsScanning(false); setIsLoading(false);
    if (!result.success || !result.user) { setError(result.error || 'Passkey sign-in could not be completed.'); return; }
    setCurrentUser(result.user);
    setNotice('Passkey verified. Opening your account…');
    window.setTimeout(() => navigate(destinationFor(result.user!)), 450);
  };

  const handleEmailSetup = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null); setNotice(null); setIsLoading(true);
    const result = await authService.requestPasskeyEnrollment(email, role, undefined, false);
    setIsLoading(false);
    if (!result.success) { setError(result.error || 'Could not request a passkey setup link.'); return; }
    setNotice('Supabase accepted the request. Check your inbox and spam folder for a secure setup link.');
  };

  const handleDemoLogin = async (demoUser: typeof DEMO_CUSTOMER | typeof DEMO_HOTEL_PARTNER) => {
    setError(null); setIsLoading(true);
    try {
      await authService.signOut();
      setCurrentUser(demoUser);
      navigate(demoUser.role === 'host' ? '/host/dashboard' : '/search');
    } catch {
      setError('Sign out of the current live account before switching to a demo profile.');
    } finally { setIsLoading(false); }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-3 mb-6">
          <img src="/logo.jpg" alt="SnapSlot" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-200 shadow-md" />
          <span className="text-2xl font-black tracking-tight text-slate-900">SNAP<span className="text-blue-600">SLOT</span></span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Sign in with your passkey</h1>
        <p className="mt-2 text-sm text-slate-600">Use your device fingerprint, Face ID, PIN, or saved passkey.</p>
        <p className="mt-2 text-xs text-slate-600">New to SnapSlot? <Link to={`/register?role=${role}`} className="font-bold text-blue-600 hover:underline">Create an account and add a passkey</Link></p>
      </div>

      <section className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="relative overflow-hidden bg-white border border-slate-200 py-7 px-6 sm:rounded-3xl sm:px-9 shadow-xl space-y-5">
          {notice && <div role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 animate-in fade-in">{notice}</div>}
          {error && <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800 animate-in fade-in"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}

          {!passkeySupported && <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">This browser or connection does not support passkeys. Use a current browser over HTTPS, or open localhost during development.</div>}

          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
            <button type="button" onClick={() => setRole('customer')} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${role === 'customer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}><User className="h-4 w-4 text-blue-600" />Customer</button>
            <button type="button" onClick={() => setRole('host')} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${role === 'host' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}><Building2 className="h-4 w-4 text-blue-600" />Hotel Partner</button>
          </div>

          <button type="button" onClick={() => void handlePasskeyLogin()} disabled={!passkeySupported || isLoading} className="group relative flex min-h-16 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-slate-950 px-5 py-4 font-bold text-white shadow-lg transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50">
            {isScanning && <span className="absolute inset-0 animate-pulse bg-blue-500/15" aria-hidden="true" />}
            <span className={`relative flex h-10 w-10 items-center justify-center rounded-full ${isScanning ? 'animate-pulse bg-blue-400/20 ring-4 ring-blue-300/20' : 'bg-white/10'}`}><Fingerprint className={`h-6 w-6 ${isScanning ? 'text-cyan-300' : 'text-white'}`} /></span>
            <span className="relative text-left"><span className="block">{isScanning ? 'Waiting for fingerprint…' : isLoading ? 'Connecting securely…' : 'Sign in with fingerprint'}</span><span className="mt-0.5 block text-xs font-normal text-slate-300">Your device keeps your biometric private</span></span>
          </button>

          <div className="relative py-1"><div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200" /></div><div className="relative flex justify-center"><span className="bg-white px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">First time or new device?</span></div></div>

          <form onSubmit={handleEmailSetup} className="space-y-3">
            <label className="block text-xs font-bold uppercase text-slate-700">Email for a one-time passkey setup link</label>
            <Input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" icon={<Mail className="h-4 w-4" />} />
            <Button type="submit" variant="secondary" size="lg" className="w-full font-bold" isLoading={isLoading} disabled={!email.trim()}>Email secure setup link</Button>
            <p className="text-center text-[11px] leading-5 text-slate-500">After confirming your email, you’ll register a passkey once. Returning sign-in uses the passkey prompt.</p>
          </form>

          <div className="border-t border-slate-100 pt-4 text-center space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">Use as a demo user</span>
            <div className="flex flex-col gap-1.5 text-xs">
              <button type="button" disabled={isLoading} onClick={() => void handleDemoLogin(DEMO_CUSTOMER)} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left font-medium hover:bg-slate-100 disabled:opacity-50"><span><span className="block font-bold text-slate-900">Customer demo</span><span className="text-[11px] text-slate-500">Explore search, profile, and customer pages</span></span><PlayCircle className="h-4 w-4 text-blue-600" /></button>
              <button type="button" disabled={isLoading} onClick={() => void handleDemoLogin(DEMO_HOTEL_PARTNER)} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left font-medium hover:bg-slate-100 disabled:opacity-50"><span><span className="block font-bold text-slate-900">Hotel partner demo</span><span className="text-[11px] text-slate-500">Explore sample property and partner dashboard</span></span><PlayCircle className="h-4 w-4 text-emerald-600" /></button>
            </div>
          </div>
          <p className="flex items-start gap-2 text-[10px] leading-4 text-slate-400"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />Supabase Auth verifies passkeys. SnapSlot never receives or stores your fingerprint.</p>
        </div>
      </section>
    </main>
  );
};
