import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ClipboardList, LogOut, ShieldCheck, Users } from 'lucide-react';
import { assignSecurityGuard, fetchRecentSecurityLogs, fetchRecentVisitors, insertSecurityLog, insertVisitorRecord, recordVisitorCheckout, syncSecurityProfile } from './securityService';
import { SecurityLog, SecurityProfile, Severity, VisitorRecord } from './securityTypes';
import { useSecuritySupabase } from './SecuritySupabaseProvider';

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
const input = 'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export const SecurityDashboard: React.FC = () => {
  const navigate = useNavigate();
  const client = useSecuritySupabase();
  const [user, setUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [profile, setProfile] = useState<SecurityProfile | null>(null);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [room, setRoom] = useState('');
  const [incident, setIncident] = useState('');
  const [severity, setSeverity] = useState<Severity>('low');
  const [guardId, setGuardId] = useState('');

  useEffect(() => {
    let mounted = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (mounted) { setUser(session?.user ?? null); setAuthLoaded(true); }
    });
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError('Could not read the current Supabase session. Sign in again.');
      setUser(data.session?.user ?? null);
      setAuthLoaded(true);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, [client]);

  const refreshRecords = useCallback(async (activeProfile: SecurityProfile) => {
    if (!activeProfile.hotel_id) return;
    if (activeProfile.role !== 'manager') {
      setLogs([]);
      setVisitors([]);
      return;
    }
    const [nextLogs, nextVisitors] = await Promise.all([
      fetchRecentSecurityLogs(client, activeProfile.role === 'manager' ? 50 : 10),
      fetchRecentVisitors(client, activeProfile.role === 'manager' ? 50 : 10),
    ]);
    setLogs(nextLogs);
    setVisitors(nextVisitors);
  }, [client]);

  useEffect(() => {
    let mounted = true;
    if (!authLoaded) return () => { mounted = false; };
    if (!user) { setLoading(false); return () => { mounted = false; }; }
    setLoading(true);
    setError('');
    syncSecurityProfile(client, user)
      .then(async (nextProfile) => {
        if (!mounted) return;
        setProfile(nextProfile);
        if (nextProfile.is_active && nextProfile.hotel_id) await refreshRecords(nextProfile);
      })
      .catch((cause: unknown) => { if (mounted) setError(errorMessage(cause)); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [authLoaded, client, refreshRecords, user]);

  if (authLoaded && !user) return <Navigate to="/login?next=%2Fsecurity%2Fdashboard" replace />;
  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-600">Loading secure workspace…</main>;

  const runAction = async (operation: () => Promise<void>, successMessage: string) => {
    setBusy(true); setError(''); setMessage('');
    try {
      await operation();
      setMessage(successMessage);
      if (profile) await refreshRecords(profile);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  };

  const submitVisitor = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile?.hotel_id) return;
    await runAction(async () => {
      await insertVisitorRecord(client, { hotel_id: profile.hotel_id!, name: visitorName.trim(), room_to_visit: room.trim() });
      setVisitorName(''); setRoom('');
    }, 'Visitor check-in recorded.');
  };

  const submitIncident = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile?.hotel_id) return;
    await runAction(async () => {
      await insertSecurityLog(client, { hotel_id: profile.hotel_id!, action_performed: 'Incident reported', severity, notes: incident.trim() });
      setIncident(''); setSeverity('low');
    }, 'Security incident log saved.');
  };

  const assignGuard = async (event: FormEvent) => {
    event.preventDefault();
    await runAction(async () => {
      await assignSecurityGuard(client, guardId.trim());
      setGuardId('');
    }, 'Guard assigned to this hotel.');
  };

  const finishCheckout = async (visitorId: string) => runAction(
    () => recordVisitorCheckout(client, visitorId), 'Visitor check-out recorded.');

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <Link to="/" className="text-sm font-black tracking-[0.16em] text-cyan-300">SNAPSLOT <span className="font-medium tracking-normal text-slate-300">/ HOTEL SECURITY</span></Link>
          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{profile?.full_name || user?.user_metadata?.full_name || 'Security user'}</p><p className="text-xs capitalize text-slate-400">{profile?.role?.replace('_', ' ') || 'Security account'}</p></div>
            <button onClick={() => { void client.auth.signOut({ scope: 'local' }).then(() => navigate('/login')); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"><LogOut size={16} /> Sign out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-semibold uppercase tracking-widest text-cyan-700">Access operations</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Hotel security workspace</h1><p className="mt-2 text-sm text-slate-600">Visitor records and security actions are protected by hotel-level database policies.</p></div>
          {profile?.hotel_id && <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><ShieldCheck className="mr-1 inline" size={14} /> Hotel assigned</span>}
        </div>

        {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
        {message && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}

        {!profile?.is_active && <section className={`${panel} border-rose-200 bg-rose-50`}><h2 className="font-bold text-rose-900">This account is inactive</h2><p className="mt-1 text-sm text-rose-800">Ask your hotel manager to reactivate your security profile.</p></section>}
        {profile?.is_active && !profile.hotel_id && <section className={`${panel} border-amber-200 bg-amber-50`}><h2 className="font-bold text-amber-950">Waiting for hotel assignment</h2><p className="mt-1 text-sm text-amber-900">Your account is verified, but it cannot view or record hotel data until a manager assigns it to a hotel.</p></section>}

        {profile?.is_active && profile.hotel_id && profile.role === 'security_guard' && <div className="grid gap-5 lg:grid-cols-2">
          <form onSubmit={submitVisitor} className={panel}>
            <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-cyan-100 p-2.5 text-cyan-800"><Users size={20} /></span><div><h2 className="font-bold">Log visitor</h2><p className="text-sm text-slate-500">Add a visitor check-in for your assigned hotel.</p></div></div>
            <label className="block text-sm font-medium">Visitor name<input required maxLength={160} autoComplete="name" className={input} value={visitorName} onChange={e => setVisitorName(e.target.value)} /></label>
            <label className="mt-4 block text-sm font-medium">Room to visit<input required maxLength={80} className={input} value={room} onChange={e => setRoom(e.target.value)} /></label>
            <button disabled={busy} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Record check-in'}<ArrowRight size={17} /></button>
          </form>
          <form onSubmit={submitIncident} className={panel}>
            <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-amber-100 p-2.5 text-amber-800"><AlertTriangle size={20} /></span><div><h2 className="font-bold">Log incident</h2><p className="text-sm text-slate-500">Create an append-only security event.</p></div></div>
            <label className="block text-sm font-medium">Incident details<textarea required maxLength={2000} rows={4} className={input} value={incident} onChange={e => setIncident(e.target.value)} /></label>
            <label className="mt-4 block text-sm font-medium">Severity<select className={input} value={severity} onChange={e => setSeverity(e.target.value as Severity)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <button disabled={busy} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save incident log'}<ArrowRight size={17} /></button>
          </form>
        </div>}

        {profile?.is_active && profile.hotel_id && profile.role === 'manager' && <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <article className={panel}><p className="text-sm text-slate-500">Security events</p><p className="mt-2 text-3xl font-bold">{logs.length}</p><p className="text-xs text-slate-500">Most recent records</p></article>
            <article className={panel}><p className="text-sm text-slate-500">Visitor records</p><p className="mt-2 text-3xl font-bold">{visitors.length}</p><p className="text-xs text-slate-500">Most recent check-ins</p></article>
            <article className={panel}><p className="text-sm text-slate-500">Currently checked in</p><p className="mt-2 text-3xl font-bold">{visitors.filter(visitor => !visitor.check_out_time).length}</p><p className="text-xs text-slate-500">Within the recent visitor list</p></article>
          </div>
          <section className={panel}>
            <div className="mb-4 flex items-center gap-3"><span className="rounded-xl bg-indigo-100 p-2.5 text-indigo-800"><ShieldCheck size={20} /></span><div><h2 className="font-bold">Assign a security guard</h2><p className="text-sm text-slate-500">Only an unassigned guard account can be added to this hotel.</p></div></div>
            <form onSubmit={assignGuard} className="flex flex-col gap-3 sm:flex-row"><input required className={`${input} mt-0`} aria-label="Guard Supabase user ID" placeholder="Guard Supabase user ID" value={guardId} onChange={e => setGuardId(e.target.value)} /><button disabled={busy} className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Assign guard</button></form>
          </section>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className={panel}><div className="mb-4 flex items-center gap-2"><ClipboardList size={19} className="text-cyan-800" /><h2 className="font-bold">Recent security logs</h2></div><div className="divide-y divide-slate-100">{logs.length ? logs.map(log => <article key={log.id} className="py-3 first:pt-0"><div className="flex justify-between gap-3"><p className="font-medium">{log.action_performed}</p><span className="h-fit rounded-full bg-slate-100 px-2 py-1 text-xs capitalize text-slate-700">{log.severity}</span></div><p className="mt-1 text-xs text-slate-500">{new Date(log.occurred_at).toLocaleString()} · {log.guard_id}</p>{log.notes && <p className="mt-2 text-sm text-slate-600">{log.notes}</p>}</article>) : <p className="py-5 text-sm text-slate-500">No security logs yet.</p>}</div></section>
            <section className={panel}><div className="mb-4 flex items-center gap-2"><Users size={19} className="text-cyan-800" /><h2 className="font-bold">Recent visitors</h2></div><div className="divide-y divide-slate-100">{visitors.length ? visitors.map(visitor => <article key={visitor.id} className="flex items-center justify-between gap-3 py-3 first:pt-0"><div><p className="font-medium">{visitor.name} <span className="text-sm font-normal text-slate-500">· Room {visitor.room_to_visit}</span></p><p className="mt-1 text-xs text-slate-500">In {new Date(visitor.check_in_time).toLocaleString()} · {visitor.check_out_time ? `Out ${new Date(visitor.check_out_time).toLocaleString()}` : 'Still checked in'}</p><p className="mt-1 text-xs text-slate-400">Verified by {visitor.verified_by_guard_id}</p></div>{!visitor.check_out_time && <button disabled={busy} onClick={() => void finishCheckout(visitor.id)} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50">Check out</button>}</article>) : <p className="py-5 text-sm text-slate-500">No visitor records yet.</p>}</div></section>
          </div>
        </div>}
      </div>
    </main>
  );
};
