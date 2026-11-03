import React from 'react';
import { Link } from 'react-router-dom';

export const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-6 text-xs text-slate-600 leading-relaxed shadow-sm font-medium">
          <p>
            At SnapSlot Technologies, we respect your privacy and protect personal data collected during your hourly stay reservations. This policy outlines how information is collected, encrypted, and utilized.
          </p>
          <h3 className="text-base font-bold text-slate-900">1. Information We Collect</h3>
          <p>
            We collect guest contact details (name, email, phone number) required for booking generation, secure payment processing, and regulatory front desk verification at partner properties.
          </p>
          <h3 className="text-base font-bold text-slate-900">2. Payment Security</h3>
          <p>
            Payment transactions are tokenized and processed via certified PCI-DSS compliant gateways (Razorpay). SnapSlot never stores raw debit/credit card numbers or CVVs on our servers.
          </p>
          <h3 className="text-base font-bold text-slate-900">3. Data Retention</h3>
          <p>
            Booking history and check-in audit logs are stored securely in compliance with applicable hospitality and regulatory recordkeeping laws.
          </p>
        </div>
      </div>
    </div>
  );
};

export const TermsConditions: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Terms & Conditions</h1>
        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-6 text-xs text-slate-600 leading-relaxed shadow-sm font-medium">
          <p>
            Welcome to SnapSlot. By using our platform to search, reserve, or list hourly hotel inventory, you agree to comply with the terms set forth below.
          </p>
          <h3 className="text-base font-bold text-slate-900">1. Nature of the Service</h3>
          <p>
            SnapSlot provides a digital platform connecting customers seeking short-duration hotel stays with licensed hospitality operators. All bookings are bound to the specific hourly slot selected.
          </p>
          <h3 className="text-base font-bold text-slate-900">2. Mandatory Identification</h3>
          <p>
            Check-in is subject to physical verification of Government-issued photo ID for all adult occupants. Partner hotels reserve the statutory right to decline admission to guests unable to present valid identification.
          </p>
          <h3 className="text-base font-bold text-slate-900">3. Overstay Charges</h3>
          <p>
            Guests must vacate rooms promptly upon conclusion of their reserved hourly duration. Unauthorised overstays are subject to standard hourly overstay penalty tariffs.
          </p>
        </div>
      </div>
    </div>
  );
};

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center text-slate-900 p-6 text-center">
      <span className="text-6xl font-black text-blue-600 font-mono mb-2">404</span>
      <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Page Not Found</h1>
      <p className="text-xs text-slate-500 max-w-sm mb-6 font-medium">
        The page you are looking for does not exist or has been moved to another slot.
      </p>
      <Link to="/" className="px-6 py-3 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl text-sm font-bold transition-all shadow-sm">
        Back to SnapSlot Home
      </Link>
    </div>
  );
};
