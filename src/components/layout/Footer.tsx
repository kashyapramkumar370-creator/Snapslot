import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Clock, Award, QrCode } from 'lucide-react';
import { SnapSlotLogo } from '@/components/common/SnapSlotLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-50 border-t border-slate-200 text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="inline-block">
              <SnapSlotLogo size="md" />
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              India's universal hourly hospitality and space platform. Book comfortable hotel rooms, silent study libraries, and high-performance gaming studios by the hour.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-800 font-bold pt-2">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Launch City: Lucknow, UP</span>
            </div>
          </div>

          {/* Service Categories (Luggage removed) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Services & Spaces</h4>
            <ul className="space-y-2 text-xs font-medium">
              <li><Link to="/search" className="hover:text-blue-600 transition-colors">Hourly Hotels & Stays</Link></li>
              <li><Link to="/study" className="hover:text-blue-600 transition-colors">Silent Study Pods & Libraries</Link></li>
              <li><Link to="/gaming" className="hover:text-blue-600 transition-colors">RTX 4080 & PS5 Gaming Lounges</Link></li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform & Partners</h4>
            <ul className="space-y-2 text-xs font-medium">
              <li><Link to="/about" className="hover:text-blue-600 transition-colors">About SnapSlot</Link></li>
              <li><Link to="/partner-register" className="text-blue-600 font-bold hover:underline">List Your Hotel</Link></li>
              <li><Link to="/help" className="hover:text-blue-600 transition-colors">Customer Support</Link></li>
              <li><Link to="/faq" className="hover:text-blue-600 transition-colors">Frequently Asked Questions</Link></li>
              <li><Link to="/contact" className="hover:text-blue-600 transition-colors">Contact Our Team</Link></li>
            </ul>
          </div>

          {/* Policies & Trust */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Policies & Trust</h4>
            <ul className="space-y-2 text-xs font-medium">
              <li><Link to="/cancellation-policy" className="hover:text-blue-600 transition-colors">Hourly Cancellation Policy</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-blue-600 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-blue-600 transition-colors">Terms & Conditions</Link></li>
            </ul>
            <div className="p-3.5 bg-white border border-slate-200 rounded-2xl text-[11px] text-slate-600 space-y-1 mt-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-slate-900 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Verified Clean Properties</span>
              </div>
              <p>Every partner venue is physically inspected for security, hygiene, and high-speed Wi-Fi.</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} SnapSlot Technologies Private Limited. All rights reserved.</p>
          <div className="flex items-center gap-6 font-medium">
            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-blue-600" /> 1h to 24h Slots</span>
            <span className="flex items-center gap-1.5"><Award className="w-3.5 h-3.5 text-amber-500" /> Instant Verified Check-in</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
