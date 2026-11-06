import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

// Customer Pages
import { Home } from '@/pages/Home';
import { Search } from '@/pages/Search';
import { HotelDetails } from '@/pages/HotelDetails';
import { RoomDetail } from '@/pages/RoomDetail';
import { Checkout } from '@/pages/Checkout';
import { Confirmation } from '@/pages/Confirmation';
import { MyBookings } from '@/pages/MyBookings';
import { Profile } from '@/pages/Profile';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { AuthCallback } from '@/pages/AuthCallback';
import { UpdatePassword } from '@/pages/UpdatePassword';
import { Help } from '@/pages/Help';
import { About } from '@/pages/About';
import { Contact } from '@/pages/Contact';
import { FAQ } from '@/pages/FAQ';
import { CancellationPolicy } from '@/pages/CancellationPolicy';
import { PrivacyPolicy, TermsConditions, NotFound } from '@/pages/LegalAndNotFound';

// New Universal Category Discovery & Detail Pages
import { StudyDiscovery } from '@/pages/study/StudyDiscovery';
import { StudySpaceDetail } from '@/pages/study/StudySpaceDetail';
import { GamingDiscovery } from '@/pages/gaming/GamingDiscovery';
import { GamingVenueDetail } from '@/pages/gaming/GamingVenueDetail';
import { BecomeAPartner } from '@/pages/partner/BecomeAPartner';
import { VendorPropertyRegister } from '@/pages/partner/VendorPropertyRegister';
import { Membership } from '@/pages/Membership';

// Fast Express Check-in Scanner
import { PartnerScanner } from '@/pages/staff/PartnerScanner';
import { SupabaseSessionSync } from '@/components/auth/SupabaseSessionSync';

// Host Pages
import { HostDashboard } from '@/pages/host/HostDashboard';
import { HostProperties } from '@/pages/host/HostProperties';
import { AddProperty } from '@/pages/host/AddProperty';
import { HostRooms, AddRoom } from '@/pages/host/HostRooms';
import { HostBookings, HostEarnings } from '@/pages/host/HostBookingsAndEarnings';

// Staff Pages
import { StaffDashboard, StaffCheckIn } from '@/pages/staff/StaffTerminal';
import { useAppStore } from '@/services/store';

const HotelSecurityModule = React.lazy(() => import('@/security/HotelSecurityModule').then(module => ({ default: module.HotelSecurityModule })));

// Admin Pages
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminBookings, AdminUsers, AdminPayments } from '@/pages/admin/AdminPages';

// Layout wrapper for customer public pages
const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex flex-col min-h-screen bg-white">
    <Navbar />
    <div className="flex-1">{children}</div>
    <Footer />
  </div>
);

const DemoNotice: React.FC = () => {
  const isDemo = useAppStore(state => Boolean(state.currentUser?.is_demo));
  if (!isDemo) return null;
  return (
    <div role="status" className="sticky top-0 z-[60] bg-amber-100 px-4 py-2 text-center text-xs font-bold text-amber-900 border-b border-amber-300">
      DEMO ACCOUNT — sample profile and local-only changes; no real booking, payment, or photo upload is created.
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <SupabaseSessionSync />
      <DemoNotice />
      <Routes>
        {/* Separate hotel security workspace using the shared Supabase Auth session. */}
        <Route path="/security/*" element={<React.Suspense fallback={<main className="grid min-h-screen place-items-center bg-slate-950 text-white">Loading hotel security…</main>}><HotelSecurityModule /></React.Suspense>} />

        {/* Customer Public Routes */}
        <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
        <Route path="/explore" element={<PublicLayout><Search /></PublicLayout>} />
        <Route path="/search" element={<PublicLayout><Search /></PublicLayout>} />
        <Route path="/stays" element={<PublicLayout><Search /></PublicLayout>} />
        <Route path="/hotel/:id" element={<PublicLayout><HotelDetails /></PublicLayout>} />
        <Route path="/hotel/:id/room/:roomId" element={<PublicLayout><RoomDetail /></PublicLayout>} />

        {/* Study Category Routes */}
        <Route path="/study" element={<PublicLayout><StudyDiscovery /></PublicLayout>} />
        <Route path="/study/:id" element={<PublicLayout><StudySpaceDetail /></PublicLayout>} />

        {/* Gaming Category Routes */}
        <Route path="/gaming" element={<PublicLayout><GamingDiscovery /></PublicLayout>} />
        <Route path="/gaming/:id" element={<PublicLayout><GamingVenueDetail /></PublicLayout>} />

        {/* Booking & Passes */}
        <Route path="/checkout/:holdId" element={<PublicLayout><Checkout /></PublicLayout>} />
        <Route path="/confirmation/:bookingId" element={<PublicLayout><Confirmation /></PublicLayout>} />
        <Route path="/booking/:id" element={<PublicLayout><Confirmation /></PublicLayout>} />
        <Route path="/booking/:id/securepass" element={<PublicLayout><Confirmation /></PublicLayout>} />
        <Route path="/my-bookings" element={<PublicLayout><MyBookings /></PublicLayout>} />
        <Route path="/profile" element={<PublicLayout><Profile /></PublicLayout>} />
        <Route path="/become-a-partner" element={<PublicLayout><BecomeAPartner /></PublicLayout>} />
        <Route path="/partner-register" element={<PublicLayout><VendorPropertyRegister /></PublicLayout>} />
        <Route path="/membership" element={<PublicLayout><Membership /></PublicLayout>} />

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/forgot-password" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/update-password" element={<UpdatePassword />} />

        {/* Informational Pages */}
        <Route path="/help" element={<PublicLayout><Help /></PublicLayout>} />
        <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
        <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
        <Route path="/faq" element={<PublicLayout><FAQ /></PublicLayout>} />
        <Route path="/how-it-works" element={<PublicLayout><Home /></PublicLayout>} />
        <Route path="/cancellation-policy" element={<PublicLayout><CancellationPolicy /></PublicLayout>} />
        <Route path="/privacy-policy" element={<PublicLayout><PrivacyPolicy /></PublicLayout>} />
        <Route path="/terms" element={<PublicLayout><TermsConditions /></PublicLayout>} />

        {/* Fast Scanner Terminal for Partners and Front-Desk */}
        <Route path="/partner/scanner" element={<PartnerScanner />} />
        <Route path="/staff/check-in" element={<PartnerScanner />} />

        {/* Host Partner Routes */}
        <Route path="/host/dashboard" element={<HostDashboard />} />
        <Route path="/partner/dashboard" element={<HostDashboard />} />
        <Route path="/host/properties" element={<HostProperties />} />
        <Route path="/host/properties/add" element={<AddProperty />} />
        <Route path="/host/rooms" element={<HostRooms />} />
        <Route path="/host/rooms/add" element={<AddRoom />} />
        <Route path="/host/bookings" element={<HostBookings />} />
        <Route path="/host/earnings" element={<HostEarnings />} />

        {/* Hotel Staff Routes */}
        <Route path="/staff/dashboard" element={<StaffDashboard />} />
        <Route path="/staff/bookings" element={<StaffDashboard />} />

        {/* Admin Platform Routes */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/hotel-approvals" element={<AdminDashboard />} />
        <Route path="/admin/bookings" element={<AdminBookings />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/payments" element={<AdminPayments />} />

        {/* 404 Catch-All */}
        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
    </BrowserRouter>
  );
};
