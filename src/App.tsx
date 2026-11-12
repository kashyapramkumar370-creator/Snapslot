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
import { SupabaseAuthSync } from '@/components/auth/SupabaseAuthSync';
import { SnapSlotChatWidget } from '@/components/chat/SnapSlotChatWidget';

// Host Pages
import { HostDashboard } from '@/pages/host/HostDashboard';
import { HostProperties } from '@/pages/host/HostProperties';
import { AddProperty } from '@/pages/host/AddProperty';
import { HostRooms, AddRoom } from '@/pages/host/HostRooms';
import { HostBookings, HostEarnings } from '@/pages/host/HostBookingsAndEarnings';

// Staff Pages
import { StaffDashboard, StaffCheckIn } from '@/pages/staff/StaffTerminal';

// Admin Pages
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminBookings, AdminUsers, AdminPayments } from '@/pages/admin/AdminPages';
import { SecretMasterLogin } from '@/pages/admin/SecretMasterLogin';
import { AutomatedBackendTestSuite } from '@/pages/admin/AutomatedBackendTestSuite';

// Layout wrapper for customer public pages
const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex flex-col min-h-screen bg-white">
    <Navbar />
    <div className="flex-1">{children}</div>
    <Footer />
  </div>
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <SupabaseAuthSync />
      <SnapSlotChatWidget />
      <Routes>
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

        {/* Secret Master Super Admin Gateway (Hidden Route) */}
        <Route path="/snapslot-master-hq" element={<SecretMasterLogin />} />
        <Route path="/master-hq" element={<SecretMasterLogin />} />
        <Route path="/ops-console" element={<SecretMasterLogin />} />

        {/* Admin Platform Routes */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/hotel-approvals" element={<AdminDashboard />} />
        <Route path="/admin/bookings" element={<AdminBookings />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
        <Route path="/admin/test-backend" element={<AutomatedBackendTestSuite />} />
        <Route path="/system-test" element={<AutomatedBackendTestSuite />} />

        {/* 404 Catch-All */}
        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
    </BrowserRouter>
  );
};
