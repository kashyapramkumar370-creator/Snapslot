import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, Building2, Fingerprint, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { authService } from '@/services/authService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Register: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'host' ? 'host' : 'customer';
  const [role, setRole] = useState<'customer' | 'host'>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setNotice(null);
    if (!agreeTerms) { setError('You must accept the SnapSlot Terms & Conditions.'); return; }
    setIsLoading(true);
    const result = await authService.requestPasskeyEnrollment(email, role, {
      full_name: name.trim(),
      phone: phone.trim(),
      requested_role: role,
      requested_business_name: hotelName.trim(),
    }, true);
    setIsLoading(false);
    if (!result.success) { setError(result.error || 'Could not start account registration.'); return; }
    setNotice('Supabase accepted the request. Open the secure email link on this device, then approve the passkey prompt to finish setup.');
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex items-center gap-3 mb-6"><img src="/logo.jpg" alt="SnapSlot" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-200 shadow-md" /><span className="text-2xl font-black tracking-tight text-slate-900">SNAP<span className="text-blue-600">SLOT</span></span></Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Create your account with a passkey</h1>
        <p className="mt-2 text-sm text-slate-600">Verify your email once, then use your fingerprint, Face ID, PIN, or device passkey.</p>
        <p className="mt-2 text-xs text-slate-600">Already registered? <Link to={`/login?role=${role}`} className="font-bold text-blue-600 hover:underline">Sign in with your passkey</Link></p>
      </div>

      <section className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white border border-slate-200 py-7 px-6 sm:rounded-3xl sm:px-9 shadow-xl space-y-5">
          {notice && <div role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 animate-in fade-in">{notice}</div>}
          {error && <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}

          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
            <button type="button" onClick={() => setRole('customer')} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${role === 'customer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}><User className="h-4 w-4 text-blue-600" />Customer</button>
            <button type="button" onClick={() => setRole('host')} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${role === 'host' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}><Building2 className="h-4 w-4 text-emerald-600" />Hotel Partner</button>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <label className="block text-xs font-bold uppercase text-slate-700">{role === 'customer' ? 'Full name' : 'Hotel owner / manager name'}<Input type="text" required maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder={role === 'customer' ? 'Your name' : 'Hotel owner name'} icon={<User className="h-4 w-4" />} /></label>
            {role === 'host' && <label className="block text-xs font-bold uppercase text-slate-700">Hotel / property name<Input type="text" required maxLength={160} value={hotelName} onChange={event => setHotelName(event.target.value)} placeholder="Your property name" icon={<Building2 className="h-4 w-4" />} /></label>}
            <label className="block text-xs font-bold uppercase text-slate-700">Email address<Input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" icon={<Mail className="h-4 w-4" />} /></label>
            <label className="block text-xs font-bold uppercase text-slate-700">Mobile phone<Input type="tel" required autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+91 98765 43210" icon={<Phone className="h-4 w-4" />} /></label>

            <label className="flex items-start gap-2 pt-1 text-xs font-medium text-slate-600 cursor-pointer"><input type="checkbox" checked={agreeTerms} onChange={event => setAgreeTerms(event.target.checked)} className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" /><span>I agree to the SnapSlot <Link to="/terms" className="font-bold text-blue-600 hover:underline">Terms</Link> and <Link to="/privacy-policy" className="font-bold text-blue-600 hover:underline">Privacy Policy</Link>.</span></label>

            <Button type="submit" variant="primary" size="lg" className="w-full font-bold shadow-md" isLoading={isLoading}><Fingerprint className="mr-2 inline h-5 w-5" />Email setup link</Button>
          </form>

          <p className="flex items-start gap-2 border-t border-slate-100 pt-4 text-[11px] leading-5 text-slate-500"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />Supabase must verify your email before it can attach a passkey. Your device keeps the fingerprint or Face ID data private.</p>
        </div>
      </section>
    </main>
  );
};
