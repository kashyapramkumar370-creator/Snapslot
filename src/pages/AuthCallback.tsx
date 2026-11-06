import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Fingerprint, LoaderCircle, ShieldCheck } from 'lucide-react';
import { toProfile } from '@/services/authProfiles';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/services/store';
import { registerCurrentPasskey } from '@/services/passkeyAuth';

export const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const flow = searchParams.get('flow');
  const setCurrentUser = useAppStore(state => state.setCurrentUser);
  const [error, setError] = useState<string | null>(null);
  const [enrollmentUser, setEnrollmentUser] = useState<any>(null);
  const [isRegisteringPasskey, setIsRegisteringPasskey] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const enrollingPasskey = flow === 'passkey-enroll';

  useEffect(() => {
    let active = true;
    let completed = false;
    const requestedRole = searchParams.get('requested_role') === 'host' ? 'host' : 'customer';
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const providerError = fragment.get('error_description') || searchParams.get('error_description');

    const finish = async (user: any) => {
      if (!active || completed || !user) return;
      completed = true;
      if (flow === 'recovery') {
        navigate('/update-password', { replace: true });
        return;
      }
      if (enrollingPasskey) {
        const { data: existingPasskeys } = await supabase.auth.passkey.list();
        if (existingPasskeys?.length) {
          await supabase.auth.signOut({ scope: 'local' });
          setError('This account already has a passkey. Sign in with your fingerprint or device passkey instead.');
          return;
        }
        setEnrollmentUser(user);
        return;
      }
      const profile = toProfile(user);
      setCurrentUser(profile);
      const destination = profile.role === 'admin' ? '/admin/dashboard'
        : profile.role === 'staff' ? '/staff/dashboard'
        : profile.role === 'host' ? '/host/dashboard'
        : requestedRole === 'host' ? '/become-a-partner'
        : '/search';
      navigate(destination, { replace: true });
    };

    if (providerError) {
      setError('This verification link is expired, already used, or invalid. Request a new one and open the newest email.');
    } else {
      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setError('Could not complete sign-in. Request a new link and try again.');
          return;
        }
        if (data.session?.user) {
          void finish(data.session.user).catch(() => {
            if (active) setError('Could not prepare passkey setup. Request a new email link and try again.');
          });
          return;
        }
        setError('This verification link is expired, already used, or invalid. Request a new one and try again.');
      }).catch(() => {
        if (active) setError('Could not complete sign-in. Request a new link and try again.');
      });
    }

    return () => { active = false; };
  }, [enrollingPasskey, flow, navigate, searchParams, setCurrentUser]);

  const handleRegisterPasskey = async () => {
    setError(null); setIsRegisteringPasskey(true);
    const result = await registerCurrentPasskey();
    setIsRegisteringPasskey(false);
    if (!result.success) { setError(result.error || 'Could not register this passkey.'); return; }
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !data.session?.user) { setError('Passkey registered, but the session expired. Sign in with your new passkey.'); return; }
    const profile = toProfile(data.session.user);
    setCurrentUser(profile);
    setSuccessToast('Passkey registered successfully. Opening your account…');
    const requestedRole = searchParams.get('requested_role') === 'host' ? 'host' : 'customer';
    const destination = profile.role === 'admin' ? '/admin/dashboard'
      : profile.role === 'staff' ? '/staff/dashboard'
      : profile.role === 'host' ? '/host/dashboard'
      : requestedRole === 'host' ? '/become-a-partner' : '/search';
    window.setTimeout(() => navigate(destination, { replace: true }), 550);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-4">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
        {successToast ? <div role="status" aria-live="polite" className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{successToast}</div> : null}
        {error ? (
          <>
            <AlertCircle className="mx-auto h-9 w-9 text-rose-600" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Email verification could not be completed</h1>
            <p role="alert" className="mt-2 text-sm text-slate-600">{error}</p>
            {enrollingPasskey && enrollmentUser ? <button type="button" onClick={() => setError(null)} className="mt-6 inline-flex font-bold text-blue-600 hover:underline">Try passkey setup again</button> : <Link to="/login" className="mt-6 inline-flex font-bold text-blue-600 hover:underline">Back to sign in</Link>}
          </>
        ) : enrollmentUser ? (
          <>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-blue-700"><Fingerprint className="h-9 w-9" /></span>
            <h1 className="mt-4 text-xl font-bold text-slate-900">Register your passkey</h1>
            <p className="mt-2 text-sm text-slate-600">Your email is verified. Continue, then approve the fingerprint, Face ID, device PIN, or security-key prompt.</p>
            <button type="button" onClick={() => void handleRegisterPasskey()} disabled={isRegisteringPasskey} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 font-bold text-white hover:bg-slate-800 disabled:opacity-50">{isRegisteringPasskey ? <><LoaderCircle className="h-5 w-5 animate-spin" />Waiting for your device…</> : <><Fingerprint className="h-5 w-5" />Register fingerprint / passkey</>}</button>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" />Biometric data stays on your device.</p>
          </>
        ) : (
          <>
            <LoaderCircle className="mx-auto h-9 w-9 animate-spin text-blue-600" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Completing secure sign-in</h1>
            <p aria-live="polite" className="mt-2 text-sm text-slate-600">Please wait while SnapSlot verifies your email.</p>
          </>
        )}
      </section>
    </main>
  );
};
