import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, Phone, Mail, MapPin, ShieldCheck, 
  Coins, Calendar, Building2, CheckCircle2, 
  Camera, ArrowRight, Clock, AlertCircle, FileText, Check, CalendarCheck 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

export const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, setCurrentUser, bookings } = useAppStore();

  // Editable customer profile fields
  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [city, setCity] = useState(currentUser?.city || 'Lucknow');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [emergencyContact, setEmergencyContact] = useState(currentUser?.emergency_contact || '');
  const [govtIdType, setGovtIdType] = useState(currentUser?.govt_id_type || 'Aadhaar Card');
  const [govtIdNumber, setGovtIdNumber] = useState(currentUser?.govt_id_number || '');
  const [avatarUrl, setAvatarUrl] = useState(
    currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'
  );

  const [isEditing, setIsEditing] = useState(false);
  const [saveToast, setSaveToast] = useState(false);

  // Sync state when currentUser changes or loads
  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.full_name || '');
      setPhone(currentUser.phone || '');
      setEmail(currentUser.email || '');
      setCity(currentUser.city || 'Lucknow');
      setAddress(currentUser.address || '');
      setEmergencyContact(currentUser.emergency_contact || '');
      setGovtIdType(currentUser.govt_id_type || 'Aadhaar Card');
      setGovtIdNumber(currentUser.govt_id_number || '');
      if (currentUser.avatar_url) {
        setAvatarUrl(currentUser.avatar_url);
      }
    }
  }, [currentUser]);

  // Avatar presets for quick photo selection
  const avatarPresets = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80'
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const updated = {
      ...currentUser,
      full_name: fullName,
      phone,
      email,
      city,
      address,
      emergency_contact: emergencyContact,
      govt_id_type: govtIdType,
      govt_id_number: govtIdNumber,
      avatar_url: avatarUrl
    };

    setCurrentUser(updated);
    setIsEditing(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const userBookings = bookings.filter(b => b.user_id === currentUser?.id);
  const completedStays = userBookings.filter(b => b.status === 'checked_out').length;
  const activeStays = userBookings.filter(b => b.status === 'checked_in' || b.status === 'confirmed').length;

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center text-slate-900 p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <User className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Sign in to Access Profile</h2>
          <p className="text-xs text-slate-500 font-medium">
            Please log in or register to manage your personal details, verify Government ID, and view your SnapSlot wallet balance.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/login">
              <Button variant="primary" className="w-full font-bold">
                Log In
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary" className="w-full font-bold">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        
        {/* Save success toast */}
        {saveToast && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm font-semibold shadow-sm animate-in fade-in duration-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Profile details saved and updated successfully!</span>
          </div>
        )}

        {/* ── PROFILE HEADER BANNER ── */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-8 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar & Photo Picker */}
            <div className="relative group shrink-0">
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-24 h-24 rounded-2xl object-cover ring-4 ring-slate-100 shadow-md"
              />
              <div className="absolute -bottom-2 -right-2 p-1.5 bg-blue-600 text-white rounded-xl shadow-md">
                <Camera className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{fullName}</h1>
                <Badge variant="blue" size="sm">Customer</Badge>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> Govt ID Verified
                </span>
              </div>

              <p className="text-xs text-slate-500 flex flex-wrap items-center justify-center sm:justify-start gap-4">
                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {email}</span>
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {phone}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {city}</span>
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <Button
                  variant={isEditing ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => setIsEditing(!isEditing)}
                >
                  {isEditing ? 'Cancel Editing' : 'Edit Profile Details'}
                </Button>

                <Link to="/my-bookings">
                  <Button variant="secondary" size="sm" className="gap-1.5 font-bold text-slate-700">
                    <CalendarCheck className="w-4 h-4" />
                    My Bookings
                  </Button>
                </Link>
              </div>
            </div>

            {/* Wallet Quick Pill */}
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 text-center shrink-0 w-full sm:w-48 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                SnapSlot Wallet
              </span>
              <div className="text-2xl font-black text-amber-900 mt-0.5">
                {currentUser?.wallet_balance || 0} <span className="text-xs font-semibold">Coins</span>
              </div>
              <p className="text-[10px] text-amber-700 mt-1">1 Coin = ₹1 (Use on any stay)</p>
            </div>
          </div>
        </div>

        {/* ── 2-COLUMN MAIN CONTENT ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Editable Details Form */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Personal Information</h2>
                  <p className="text-xs text-slate-500">
                    {isEditing ? 'Edit your profile details below and click Save.' : 'Your official verified booking credentials.'}
                  </p>
                </div>
                {!isEditing && (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Edit Info
                  </button>
                )}
              </div>

              {isEditing ? (
                /* EDIT FORM */
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {/* Photo Preset Selector */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                      Choose Profile Avatar
                    </label>
                    <div className="flex items-center gap-3">
                      {avatarPresets.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAvatarUrl(preset)}
                          className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-all ${
                            avatarUrl === preset ? 'border-blue-600 scale-105 shadow-md' : 'border-slate-200 opacity-70'
                          }`}
                        >
                          <img src={preset} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Full Name (as on Govt ID)
                      </label>
                      <Input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Mobile Phone Number
                      </label>
                      <Input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Email Address
                      </label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Home City
                      </label>
                      <Input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Residential Address
                    </label>
                    <Input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Flat / House / Street / Area"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Emergency Contact Person & Phone
                    </label>
                    <Input
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="e.g. Ramesh Verma (+91 94150 11223)"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Govt ID Document Type
                      </label>
                      <select
                        value={govtIdType}
                        onChange={(e) => setGovtIdType(e.target.value)}
                        className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Aadhaar Card">Aadhaar Card</option>
                        <option value="Driving License">Driving License</option>
                        <option value="Voter ID">Voter ID</option>
                        <option value="Passport">Passport</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Govt ID Number
                      </label>
                      <Input
                        type="text"
                        value={govtIdNumber}
                        onChange={(e) => setGovtIdNumber(e.target.value)}
                        placeholder="e.g. 5678 1234 9012"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                    <Button type="button" variant="secondary" onClick={() => setIsEditing(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary">
                      Save Changes
                    </Button>
                  </div>
                </form>
              ) : (
                /* READ-ONLY VIEW */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Full Name
                    </span>
                    <p className="text-sm font-bold text-slate-900">{fullName}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Phone Number
                    </span>
                    <p className="text-sm font-bold text-slate-900">{phone}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Email Address
                    </span>
                    <p className="text-sm font-bold text-slate-900">{email}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Location
                    </span>
                    <p className="text-sm font-bold text-slate-900">{city}, Uttar Pradesh</p>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Address
                    </span>
                    <p className="text-xs text-slate-700">{address || 'No address added yet'}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Government ID
                    </span>
                    {currentUser.govt_id_number ? (
                      <p className="text-xs font-bold text-slate-800">
                        {currentUser.govt_id_type || 'ID'}: {currentUser.govt_id_number}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Not provided yet</p>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Emergency Contact
                    </span>
                    <p className="text-xs text-slate-700">{emergencyContact || 'Not specified'}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Identity Verification Info Card */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={`p-3 ${currentUser.id_verified ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'} rounded-2xl`}>
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Identity Verification</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {currentUser.govt_id_number 
                        ? `${currentUser.govt_id_type || 'Govt ID'} (${currentUser.govt_id_number}) is recorded. Please carry physical ID during hotel check-in.`
                        : 'Government-issued ID (Aadhaar, Passport, Driving License, or Voter ID) will be verified by hotel staff at check-in.'}
                    </p>
                  </div>
                </div>

                <Badge variant={currentUser.id_verified ? 'emerald' : 'blue'} size="sm">
                  {currentUser.id_verified ? 'Verified ✓' : 'At Check-in'}
                </Badge>
              </div>
            </div>
          </div>

          {/* Right Column: Account Status & List Your Hotel */}
          <div className="space-y-6">
            {/* Account Quick Status */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Account Status
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <span className="text-xs font-semibold text-slate-700">Account Type</span>
                  <span className={`text-xs font-bold ${currentUser.id_verified ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-slate-700 bg-slate-100 border-slate-200'} px-2.5 py-1 rounded-lg border`}>
                    {currentUser.role === 'host' ? 'Hotel Partner' : currentUser.id_verified ? 'Verified Customer' : 'Registered Customer'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <span className="text-xs font-semibold text-slate-700">Security Status</span>
                  <span className={`text-xs font-bold ${currentUser.id_verified ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50 border-amber-200'} px-2.5 py-1 rounded-lg border`}>
                    {currentUser.id_verified ? 'ID Verified' : 'Verify at Check-in'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <span className="text-xs font-semibold text-slate-700">Primary City</span>
                  <span className="text-xs font-bold text-slate-900">{city}</span>
                </div>
              </div>
            </div>

            {/* Quick Action: Search & Explore Stays */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-600 text-white rounded-xl">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-sm">Need a Short Stay?</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Book hourly slots from 1 to 24 hours in top verified Lucknow hotels. Flexible check-in, transparent hourly rates & zero advance fees.
              </p>
              <Link to="/search" className="block pt-1">
                <Button variant="primary" size="sm" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold">
                  Explore Hourly Hotels
                </Button>
              </Link>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
