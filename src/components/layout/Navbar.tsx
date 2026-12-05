import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Menu, X, ChevronDown, User, Building2, 
  Coins, LogOut, Bed, CalendarCheck, Shield, Home as HomeIcon 
} from 'lucide-react';
import { useClerk } from '@clerk/react';
import { rememberResumePath, useAppStore } from '@/services/store';
import { SnapSlotLogo } from '@/components/common/SnapSlotLogo';
import { flushCloudState } from '@/services/cloudState';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useClerk();
  const { currentUser, logout } = useAppStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };
    if (isUserDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserDropdownOpen]);

  const handleLogout = async () => {
    if (currentUser && !currentUser.is_demo) {
      rememberResumePath(currentUser.id, `${location.pathname}${location.search}`);
      await flushCloudState(currentUser.id);
    }

    // Sign out from Clerk only for real Clerk sessions
    if (currentUser && !currentUser.is_demo) {
      try {
        await signOut();
      } catch (error) {
        console.error('Clerk sign out failed:', error);
      }
    }

    logout(`${location.pathname}${location.search}`);
    setIsUserDropdownOpen(false);
    setIsMenuOpen(false);
    navigate('/');
  };

  // Clean navigation: Study and Gaming options are positioned below on the page for booking
  const navLinks = [
    { label: 'Hourly Hotels', to: '/search?category=stays', icon: Bed },
    { label: 'PG & Co-Living', to: '/search?category=pg', icon: HomeIcon },
  ];

  return (
    <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Logo with User's Authentic Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <SnapSlotLogo size="md" />
          </Link>

          {/* Desktop Center Navigation Links */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;
              const Icon = link.icon;
              return (
                <Link 
                  key={link.to}
                  to={link.to} 
                  className={`text-xs font-bold transition-all duration-150 flex items-center gap-2 py-2 border-b-2 ${
                    isActive 
                      ? 'border-blue-600 text-blue-600' 
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Desktop Right Actions: List Your Hotel & Profile */}
          <div className="hidden md:flex items-center gap-3.5">
            {/* List Your Hotel Button - Only shown when guest/not logged in */}
            {!currentUser && (
              <Link 
                to="/partner-register" 
                className="text-xs font-bold text-slate-800 hover:text-blue-600 transition-colors flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 shadow-xs"
              >
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>List Your Hotel</span>
              </Link>
            )}

            {currentUser ? (
              /* LOGGED IN USER */
              <div className="flex items-center gap-3">
                {currentUser.role === 'host' && (
                  <Link 
                    to="/host/dashboard"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Partner Dashboard</span>
                  </Link>
                )}

                {currentUser.role === 'customer' && (
                  <Link 
                    to="/profile"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs text-amber-900 font-bold hover:bg-amber-100 transition-colors"
                  >
                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                    <span>{currentUser.wallet_balance} Coins</span>
                  </Link>
                )}

                {/* User Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    className="flex items-center gap-2.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 transition-colors shadow-xs"
                  >
                    {currentUser.avatar_url ? (
                      <img src={currentUser.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                        {currentUser.full_name.charAt(0)}
                      </div>
                    )}
                    <span className="max-w-[120px] truncate">{currentUser.full_name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  </button>

                  {isUserDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3 py-2 border-b border-slate-100">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{currentUser.full_name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${
                          currentUser.role === 'admin' 
                            ? 'bg-violet-50 text-violet-700 border-violet-200' 
                            : (currentUser.role === 'host' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-700 border-slate-200')
                        }`}>
                          {currentUser.role === 'admin' ? 'Super Admin' : (currentUser.role === 'host' ? 'Hotel Partner' : 'Customer Account')}
                        </span>
                      </div>

                      <div className="py-1">
                        {currentUser.role === 'admin' && (
                          <Link
                            to="/admin"
                            onClick={() => setIsUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-violet-700 bg-violet-50/70 rounded-xl hover:bg-violet-100 transition-colors mb-1"
                          >
                            <Shield className="w-4 h-4 text-violet-600" />
                            <span>👑 Admin Control Center</span>
                          </Link>
                        )}

                        {currentUser.role === 'host' && (
                          <Link
                            to="/host/dashboard"
                            onClick={() => setIsUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-blue-700 bg-blue-50/70 rounded-xl hover:bg-blue-100 transition-colors mb-1"
                          >
                            <Building2 className="w-4 h-4 text-blue-600" />
                            <span>Partner Dashboard</span>
                          </Link>
                        )}

                        <Link
                          to="/profile"
                          onClick={() => setIsUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
                        >
                          <User className="w-4 h-4 text-slate-500" />
                          <span>My Profile & Account</span>
                        </Link>

                        <Link
                          to="/my-bookings"
                          onClick={() => setIsUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
                        >
                          <CalendarCheck className="w-4 h-4 text-slate-500" />
                          <span>My Bookings</span>
                        </Link>
                      </div>

                      <div className="pt-1 border-t border-slate-100 space-y-1">
                        <Link
                          to="/login"
                          onClick={() => setIsUserDropdownOpen(false)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-blue-600 rounded-xl hover:bg-blue-50 transition-colors"
                        >
                          <Shield className="w-4 h-4" />
                          <span>Switch Portal / Demo ID</span>
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* GUEST STATE */
              <div className="flex items-center gap-2.5">
                <Link 
                  to="/login"
                  className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Log In
                </Link>
                <Link 
                  to="/register"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-transform hover:scale-[1.02]"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger menu toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-slate-800 hover:text-black rounded-xl hover:bg-slate-100"
              aria-label="Toggle Navigation Menu"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── MOBILE SLIDE-DOWN DRAWER ── */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4 shadow-lg animate-in fade-in duration-150">
          <div className="space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link 
                  key={link.to}
                  to={link.to} 
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-700 rounded-xl hover:bg-slate-50"
                >
                  <Icon className="w-4 h-4 text-blue-600" />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {!currentUser && (
              <Link 
                to="/partner-register" 
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-blue-600 rounded-xl bg-blue-50 border border-blue-200"
              >
                <Building2 className="w-4 h-4" />
                <span>List Your Hotel</span>
              </Link>
            )}
          </div>

          {/* Mobile Auth Actions */}
          <div className="border-t border-slate-100 pt-4">
            {currentUser ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                    {currentUser.full_name.charAt(0)}
                  </div>
                  <div className="flex-1 truncate">
                    <p className="text-xs font-bold text-slate-900 truncate">{currentUser.full_name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{currentUser.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link 
                    to="/profile" 
                    onClick={() => setIsMenuOpen(false)}
                    className="text-center py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    Profile
                  </Link>

                  <button 
                    onClick={handleLogout}
                    className="text-center py-2 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link 
                  to="/login" 
                  onClick={() => setIsMenuOpen(false)}
                  className="text-center py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                >
                  Log In
                </Link>
                <Link 
                  to="/register" 
                  onClick={() => setIsMenuOpen(false)}
                  className="text-center py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
