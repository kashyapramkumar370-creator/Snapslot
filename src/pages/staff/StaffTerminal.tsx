import React, { useState } from 'react';
import { 
  QrCode, KeyRound, CheckCircle2, AlertCircle, 
  CalendarCheck, UserCheck, Clock, ShieldCheck, LogOut 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

export const StaffDashboard: React.FC = () => {
  const { bookings, checkOutGuest } = useAppStore();

  const today = new Date().toISOString().split('T')[0];
  const todayArrivals = bookings.filter(b => b.check_in_date === today);
  const activeOccupants = bookings.filter(b => b.status === 'checked_in');
  const pendingCheckins = bookings.filter(b => b.status === 'confirmed');

  return (
    <DashboardLayout role="staff">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Front Desk Operations Terminal</h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time hourly check-ins, guest PIN validation, and key dispatch.
          </p>
        </div>

        {/* Operational Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Today Arrivals</span>
            <div className="text-3xl font-bold text-white mt-1">{todayArrivals.length}</div>
            <span className="text-[10px] text-blue-400 mt-1 block">Scheduled for today</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Currently In Room</span>
            <div className="text-3xl font-bold text-emerald-400 mt-1">{activeOccupants.length}</div>
            <span className="text-[10px] text-emerald-400 mt-1 block">Checked in & occupying rooms</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pending Check-Ins</span>
            <div className="text-3xl font-bold text-amber-400 mt-1">{pendingCheckins.length}</div>
            <span className="text-[10px] text-amber-400 mt-1 block">Awaiting guest arrival</span>
          </div>
        </div>

        {/* Active Occupants Table */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Currently Checked-In Guests</h2>
          {activeOccupants.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No guests currently occupying rooms.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
                  <tr>
                    <th className="py-2.5">Code</th>
                    <th className="py-2.5">Room</th>
                    <th className="py-2.5">Check-in Time</th>
                    <th className="py-2.5">Must Vacate By</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {activeOccupants.map(b => (
                    <tr key={b.id}>
                      <td className="py-3 font-mono font-bold text-blue-400">{b.booking_code}</td>
                      <td className="py-3 font-medium text-white">{b.room?.name || 'Room'}</td>
                      <td className="py-3 text-slate-300">
                        {b.check_in_timestamp ? new Date(b.check_in_timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : b.check_in_time}
                      </td>
                      <td className="py-3 text-amber-400 font-bold">{b.check_out_time}</td>
                      <td className="py-3 text-right">
                        <Button 
                          variant="secondary" 
                          size="sm"
                          onClick={() => checkOutGuest(b.id)}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Check-Out Guest
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export const StaffCheckIn: React.FC = () => {
  const { verifyAndCheckIn } = useAppStore();

  const [bookingCode, setBookingCode] = useState('');
  const [pin, setPin] = useState('');
  const [result, setResult] = useState<{ success: boolean; message: string; booking?: any } | null>(null);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);

    const res = verifyAndCheckIn(bookingCode, pin);
    if (res.success && res.booking) {
      setResult({
        success: true,
        message: `Check-in Verified & Completed for ${res.booking.booking_code}! Assigned room: ${res.booking.room?.name}. Must vacate by ${res.booking.check_out_time}.`,
        booking: res.booking
      });
      setBookingCode('');
      setPin('');
    } else {
      setResult({
        success: false,
        message: res.error || 'Verification failed.'
      });
    }
  };

  return (
    <DashboardLayout role="staff">
      <div className="max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Express Guest Check-In</h1>
          <p className="text-xs text-slate-400 mt-1">
            Validate guest 6-digit PIN or Booking Code to securely release room key.
          </p>
        </div>

        {result && (
          <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
            result.success 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            {result.success ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
            <div>
              <p className="font-bold text-sm text-white mb-0.5">
                {result.success ? 'Access Granted' : 'Check-In Declined'}
              </p>
              <p>{result.message}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleVerify} className="bg-[#0E1424] border border-[#1E293B] rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Booking Reservation Code
            </label>
            <Input
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              placeholder="e.g. SNP-ABC123"
              required
              className="font-mono text-base uppercase font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Guest 6-Digit Check-in PIN
            </label>
            <Input
              type="text"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="e.g. 849201"
              required
              className="font-mono text-base font-bold text-amber-400 tracking-widest"
              icon={<KeyRound className="w-4 h-4 text-amber-400" />}
            />
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" size="lg" className="w-full font-bold">
              <ShieldCheck className="w-4 h-4" />
              Verify & Confirm Check-In
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
