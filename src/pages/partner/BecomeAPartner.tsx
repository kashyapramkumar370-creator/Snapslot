import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, BookOpen, Gamepad2, Luggage, CheckCircle2, 
  TrendingUp, ShieldCheck, Clock, Users, ArrowRight 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const BecomeAPartner: React.FC = () => {
  const navigate = useNavigate();
  const { addHotel } = useAppStore();

  const [partnerType, setPartnerType] = useState<'hotel' | 'study' | 'gaming' | 'luggage'>('hotel');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lucknow');
  const [area, setArea] = useState('Hazratganj');
  const [address, setAddress] = useState('');
  const [unitCount, setUnitCount] = useState('8');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (partnerType === 'hotel') {
      addHotel({
        host_id: 'usr-host-new',
        name: businessName,
        tagline: 'Verified Partner Property on SnapSlot',
        description: `Premium space offering short-duration stays by the hour in ${area}, ${city}.`,
        address,
        city,
        area,
        pincode: '226001',
        images: ['https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900&auto=format&fit=crop&q=80'],
        amenities: ['Wi-Fi', 'Air Conditioning', 'Clean Linen', 'Power Backup'],
        check_in_instructions: 'Show your SnapSlot QR code or 6-digit PIN at front desk.',
        hotel_policies: ['Valid Government ID required for all adult guests'],
        cancellation_policy: 'Standard SnapSlot hourly cancellation policy.'
      });
    }

    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        
        {/* Editorial Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-[#78816B] block">
            Partner with SnapSlot
          </span>
          <h1 className="text-3xl sm:text-5xl font-black font-serif text-[#252923] leading-tight">
            Make Your Available Spaces <br />
            <span className="text-[#78816B]">Work Harder.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#70736B] font-medium leading-relaxed">
            Most hotel rooms, study desks, and gaming stations sit idle during peak daytime hours. Monitise unused capacity with verified, respectful customers.
          </p>
        </div>

        {/* 4 Value Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Hotels & Stays', desc: 'Boost daytime RevPAR by up to 40% with 2h to 12h bookings', icon: Building2 },
            { title: 'Study Centers', desc: 'Fill empty library desks and study cabins during non-peak batch hours', icon: BookOpen },
            { title: 'Gaming Arenas', desc: 'Maximize rig occupancy between 11 AM and 6 PM with hourly reservations', icon: Gamepad2 },
            { title: 'Luggage Storage', desc: 'Turn extra cloakroom or retail square footage into steady daily revenue', icon: Luggage }
          ].map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div key={idx} className="p-5 bg-white rounded-3xl border border-[#E8E5DD] shadow-xs space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#F4F1E9] text-[#78816B] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-[#252923]">{pillar.title}</h4>
                <p className="text-xs text-[#70736B] leading-relaxed font-medium">{pillar.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Onboarding Form Card */}
        <div className="bg-white rounded-3xl border border-[#E8E5DD] p-8 sm:p-12 shadow-sm">
          {submitted ? (
            <div className="text-center py-10 space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold font-serif text-[#252923]">Partner Application Submitted!</h3>
              <p className="text-xs sm:text-sm text-[#70736B] max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{contactName}</strong>. Our city onboarding team for <strong>{city}</strong> has received your listing request for <strong>{businessName}</strong>. We will contact you within 24 hours to schedule verification.
              </p>
              <div className="pt-4 flex justify-center gap-3">
                <Link to="/partner/dashboard">
                  <Button variant="primary" className="bg-[#252923] text-white">
                    Open Partner Dashboard
                  </Button>
                </Link>
                <Link to="/">
                  <Button variant="secondary">Return to Homepage</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#252923] mb-1">Partner Onboarding Form</h3>
                <p className="text-xs text-[#70736B]">Tell us about your facility to begin the listing and verification process.</p>
              </div>

              {/* Service Category Radio */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-2">
                  Select Facility Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'hotel', label: 'Hotel / Stays', icon: Building2 },
                    { id: 'study', label: 'Study Center', icon: BookOpen },
                    { id: 'gaming', label: 'Gaming Arena', icon: Gamepad2 },
                    { id: 'luggage', label: 'Luggage Storage', icon: Luggage }
                  ].map(tab => {
                    const Icon = tab.icon;
                    const isSelected = partnerType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPartnerType(tab.id as any)}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                          isSelected 
                            ? 'bg-[#252923] border-[#252923] text-white shadow-xs' 
                            : 'bg-[#F4F1E9]/60 border-[#E8E5DD] text-[#252923] hover:border-[#78816B]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Business / Property Name
                  </label>
                  <Input
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Royal Heritage Inn"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Contact Person Name
                  </label>
                  <Input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Rajesh Khanna"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Official Email
                  </label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="partner@business.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Contact Mobile Number
                  </label>
                  <Input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-white border border-[#E8E5DD] rounded-xl px-3 py-2.5 text-xs font-bold text-[#252923]"
                  >
                    <option value="Lucknow">Lucknow (Active Launch)</option>
                    <option value="Delhi NCR">Delhi NCR (Expanding)</option>
                    <option value="Mumbai">Mumbai (Expanding)</option>
                    <option value="Bengaluru">Bengaluru (Expanding)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Neighbourhood / Area
                  </label>
                  <Input
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Hazratganj, Station Road"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                    Full Property Address
                  </label>
                  <Input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 42/1 Mahatma Gandhi Marg, Near Hazratganj Metro Station"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8E5DD] flex items-center justify-between">
                <span className="text-xs text-[#70736B]">
                  No upfront listing fee · 85% revenue payout to partners
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="bg-[#252923] hover:bg-black text-white font-bold"
                >
                  Submit Application & Register
                </Button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
