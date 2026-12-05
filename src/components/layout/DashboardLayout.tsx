import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { 
  Building2, CreditCard, LayoutDashboard, BedDouble, 
  CalendarCheck, ChevronLeft, ChevronRight, Menu, X, ArrowLeft,
  Users, QrCode, Activity 
} from 'lucide-react';
import { useAppStore } from '@/services/store';

export interface DashboardLayoutProps {
  children: React.ReactNode;
  role: 'host' | 'staff' | 'admin';
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, role }) => {
  const location = useLocation();
  const { currentUser, hotels, guestIssueFlags } = useAppStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const hostHotelIds = hotels
    .filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin')
    .map(h => h.id);
  const liveFlagCount = guestIssueFlags.filter(
    f => f.status === 'live_flag' && (role === 'admin' || hostHotelIds.includes(f.hotel_id))
  ).length;

  const hostLinks = [
    { label: 'Overview', to: '/host/dashboard', icon: LayoutDashboard },
    { label: 'My Properties', to: '/host/properties', icon: Building2 },
    { label: 'Manage Rooms', to: '/host/rooms', icon: BedDouble },
    { label: 'Reservations', to: '/host/bookings', icon: CalendarCheck },
    { label: 'Earnings & Payouts', to: '/host/earnings', icon: CreditCard },
  ];

  const adminLinks = [
    { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'All Reservations', to: '/admin/bookings', icon: CalendarCheck },
    { label: 'Registered Users', to: '/admin/users', icon: Users },
    { label: 'Financial Ledger', to: '/admin/payments', icon: CreditCard },
    { label: 'Reception Scanner', to: '/partner/scanner', icon: QrCode },
  ];

  const staffLinks = [
    { label: 'Front Desk Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
    { label: 'Fast Scanner Terminal', to: '/partner/scanner', icon: QrCode },
  ];

  const links = role === 'admin' ? adminLinks : role === 'staff' ? staffLinks : hostLinks;
  const hasRequiredRole = Boolean(currentUser && (currentUser.role === 'admin' || currentUser.role === role));
  if (!hasRequiredRole) {
    if (role === 'admin') {
      return <Navigate to="/snapslot-master-hq" replace />;
    }
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const roleTitle = role === 'admin' ? 'Admin Portal' : role === 'staff' ? 'Staff Operations' : 'Hotel Partner';
  const roleBadge = role === 'admin' ? 'System Administrator' : role === 'staff' ? 'Front Desk Staff' : (currentUser?.role === 'host' ? 'Verified Partner' : 'Demo Partner View');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      {/* ── SIDEBAR (Desktop) ── */}
      <aside
        className={`hidden md:flex flex-col justify-between bg-white border-r border-slate-200 transition-all duration-300 z-30 ${
          isCollapsed ? 'w-20' : 'w-64'
        } p-4 shadow-sm`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <Link to="/" className="flex items-center gap-3 overflow-hidden">
              <img src="/logo.jpg" alt="SnapSlot Partner Portal Logo" className="w-8 h-8 rounded-xl shrink-0 object-cover shadow-sm" />
              {!isCollapsed && (
                <div>
                  <span className="font-extrabold text-slate-900 text-base block leading-none">
                    SNAP<span className="text-blue-600">SLOT</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">
                    {roleTitle}
                  </span>
                </div>
              )}
            </Link>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {!isCollapsed && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                {roleBadge}
              </span>
              <p className="text-slate-900 font-bold truncate">
                {currentUser?.full_name || (role === 'admin' ? 'Platform Administrator' : 'Demo Partner Account')}
              </p>
              <p className="text-slate-500 truncate text-[11px] font-medium">
                {currentUser?.email || (role === 'admin' ? 'admin@snapslot.com' : 'partner-demo@snapslot.com')}
              </p>
            </div>
          )}

          <nav className="space-y-1.5">
            {links.map(link => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive 
                      ? 'bg-[#0F172A] text-white shadow-sm' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  title={isCollapsed ? link.label : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCollapsed && (
                    <span className="flex-1 flex items-center justify-between gap-2">
                      <span>{link.label}</span>
                      {(link.to === '/host/dashboard' || link.to === '/admin/dashboard') && liveFlagCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                          {liveFlagCount}
                        </span>
                      )}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-2">
          <Link
            to="/profile"
            className="flex items-center gap-3 px-3.5 py-2 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Back to Customer Profile</span>}
          </Link>
        </div>
      </aside>

      {/* ── MOBILE HEADER ── */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo.jpg" alt="SnapSlot Partner Portal Logo" className="w-8 h-8 rounded-lg object-cover" />
          <span className="font-bold text-slate-900 text-base">SNAPSLOT {roleTitle}</span>
        </Link>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2 text-slate-700 rounded-lg hover:bg-slate-100"
        >
          {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {isMobileOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 p-4 space-y-2">
          {links.map(link => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setIsMobileOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-slate-800 rounded-xl hover:bg-slate-50"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}

      {/* ── MAIN CONTENT ── */}
      <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
};
