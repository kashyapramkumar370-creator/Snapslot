import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, Phone, Mail, MapPin, ShieldCheck, 
  Coins, Calendar, Building2, CheckCircle2,
  Camera, ArrowRight, Clock, AlertCircle, CalendarCheck, Upload
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { validateProfileBasics } from '@/lib/profileValidation';
import { getProfileAvatarFileError, prepareProfileAvatar, profileAvatarBlobToDataUrl } from '@/lib/profileAvatar';
import { getProfileAvatarPathFromUrl, removeProfileAvatar, uploadProfileAvatar } from '@/services/profileAvatar';

function normalizeGovtIdType(value?: string): string {
  const normalized = (value || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!normalized) return '';
  if (normalized === 'passport') return 'passport';
  if (normalized === 'voterid') return 'voter_id';
  if (normalized === 'drivinglicense') return 'driving_license';
  if (normalized === 'aadhaar' || normalized === 'aadhaarcard') return 'aadhaar';
  return '';
}

function govtIdTypeLabel(value?: string): string {
  const labels: Record<string, string> = {
    aadhaar: 'Aadhaar Card',
    passport: 'Passport',
    voter_id: 'Voter ID',
    driving_license: 'Driving License',
  };
  return labels[normalizeGovtIdType(value)] || 'Government ID';
}

export const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, updateCurrentUserProfile, bookings } = useAppStore();

  // Editable customer profile fields
  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [username, setUsername] = useState(currentUser?.username || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [city, setCity] = useState(currentUser?.city || 'Lucknow');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [emergencyContact, setEmergencyContact] = useState(currentUser?.emergency_contact || '');
  const [govtIdType, setGovtIdType] = useState(normalizeGovtIdType(currentUser?.govt_id_type));
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatar_url || '');

  const [isEditing, setIsEditing] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreparingAvatar, setIsPreparingAvatar] = useState(false);
  const [pendingAvatarBlob, setPendingAvatarBlob] = useState<Blob | null>(null);

  const lastProfileId = useRef(currentUser?.id);
  const avatarGalleryRef = useRef<HTMLInputElement>(null);
  const avatarCameraRef = useRef<HTMLInputElement>(null);
  const avatarPreviewUrlRef = useRef<string | null>(null);

  const clearAvatarPreview = () => {
    if (avatarPreviewUrlRef.current) URL.revokeObjectURL(avatarPreviewUrlRef.current);
    avatarPreviewUrlRef.current = null;
  };

  useEffect(() => () => clearAvatarPreview(), []);

  // Hydration from Auth/cloud can update currentUser while someone is typing.
  // Keep the draft stable until save/cancel, except when the account changes.
  useEffect(() => {
    if (currentUser) {
      const accountChanged = lastProfileId.current !== currentUser.id;
      if (isEditing && !accountChanged) return;
      lastProfileId.current = currentUser.id;
      setFullName(currentUser.full_name || '');
      setUsername(currentUser.username || '');
      setPhone(currentUser.phone || '');
      setEmail(currentUser.email || '');
      setCity(currentUser.city || 'Lucknow');
      setAddress(currentUser.address || '');
      setEmergencyContact(currentUser.emergency_contact || '');
      setGovtIdType(normalizeGovtIdType(currentUser.govt_id_type));
      setAvatarUrl(currentUser.avatar_url || '');
    }
  }, [currentUser, isEditing]);

  // Avatar presets for quick photo selection
  const avatarPresets = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80'
  ];

  const resetProfileForm = () => {
    clearAvatarPreview();
    setPendingAvatarBlob(null);
    setFullName(currentUser?.full_name || '');
    setUsername(currentUser?.username || '');
    setPhone(currentUser?.phone || '');
    setEmail(currentUser?.email || '');
    setCity(currentUser?.city || 'Lucknow');
    setAddress(currentUser?.address || '');
    setEmergencyContact(currentUser?.emergency_contact || '');
    setGovtIdType(normalizeGovtIdType(currentUser?.govt_id_type));
    setAvatarUrl(currentUser?.avatar_url || '');
    setSaveError(null);
  };

  const handleAvatarFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    const fileError = getProfileAvatarFileError(file);
    if (fileError) {
      setSaveError(fileError);
      return;
    }

    setIsPreparingAvatar(true);
    setSaveError(null);
    try {
      const preparedImage = await prepareProfileAvatar(file);
      clearAvatarPreview();
      const previewUrl = URL.createObjectURL(preparedImage);
      avatarPreviewUrlRef.current = previewUrl;
      setPendingAvatarBlob(preparedImage);
      setAvatarUrl(previewUrl);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not prepare this photo. Try another image.');
    } finally {
      setIsPreparingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const validation = validateProfileBasics({ fullName, username, phone, city });
    if (!validation.success) {
      setSaveError(validation.error);
      return;
    }
    const { full_name, username: cleanUsername, phone: cleanPhone, city: cleanCity } = validation.values;

    setIsSaving(true);
    let result: { success: boolean; error?: string };
    let avatarToSave = avatarUrl;
    let uploadedAvatarPath: string | null = null;
    try {
      if (pendingAvatarBlob) {
        if (currentUser.is_demo) {
          avatarToSave = await profileAvatarBlobToDataUrl(pendingAvatarBlob);
        } else {
          const uploaded = await uploadProfileAvatar(currentUser.id, pendingAvatarBlob);
          avatarToSave = uploaded.url;
          uploadedAvatarPath = uploaded.path;
        }
      }
      result = await updateCurrentUserProfile({
        username: cleanUsername,
        full_name,
        phone: cleanPhone,
        city: cleanCity,
        address: address.trim(),
        emergency_contact: emergencyContact.trim(),
        govt_id_type: normalizeGovtIdType(govtIdType),
        avatar_url: avatarToSave,
      });
    } catch (error) {
      result = {
        success: false,
        error: error instanceof Error ? error.message : 'Could not save profile changes. Check your connection and try again.',
      };
    } finally {
      setIsSaving(false);
    }
    if (!result.success) {
      if (uploadedAvatarPath) {
        try { await removeProfileAvatar(currentUser.id, uploadedAvatarPath); } catch { /* Preserve the profile save error. */ }
      }
      setSaveError(result.error || 'Your profile could not be updated. Sign in again and retry.');
      return;
    }
    clearAvatarPreview();
    setPendingAvatarBlob(null);
    setAvatarUrl(avatarToSave);
    const previousAvatarPath = getProfileAvatarPathFromUrl(currentUser.avatar_url || '');
    if (previousAvatarPath && previousAvatarPath !== uploadedAvatarPath) {
      void removeProfileAvatar(currentUser.id, previousAvatarPath).catch(() => undefined);
    }
    setSaveError(null);
    setIsEditing(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const userBookings = bookings.filter(b => b.user_id === currentUser?.id);
  const completedStays = userBookings.filter(b => b.status === 'checked_out').length;
  const activeStays = userBookings.filter(b => b.status === 'checked_in' || b.status === 'confirmed').length;
  const avatarInitials = fullName.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'U';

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
        {saveError && (
          <div role="alert" className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-sm font-semibold">
            {saveError}
          </div>
        )}

        {/* ── PROFILE HEADER BANNER ── */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-8 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar & Photo Picker */}
            <div className="relative group shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`${fullName || 'User'} profile avatar`}
                  className="w-24 h-24 rounded-2xl object-cover ring-4 ring-slate-100 shadow-md"
                  onError={() => {
                    setAvatarUrl('');
                    setSaveError('That profile photo could not load. Choose another avatar before saving.');
                  }}
                />
              ) : (
                <div aria-label="Profile initials" className="w-24 h-24 rounded-2xl bg-blue-100 text-blue-700 ring-4 ring-slate-100 shadow-md flex items-center justify-center text-2xl font-black">
                  {avatarInitials}
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 p-1.5 bg-blue-600 text-white rounded-xl shadow-md">
                <Camera className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{fullName}</h1>
                <span className="text-sm font-semibold text-slate-500">@{username || 'choose-username'}</span>
                <Badge variant="blue" size="sm">
                  {currentUser.role === 'host' ? 'Hotel Partner' : currentUser.role === 'staff' ? 'Hotel Staff' : currentUser.role === 'admin' ? 'Admin' : 'Customer'}
                </Badge>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> {currentUser.id_verified ? 'Govt ID Verified' : 'ID Not Verified'}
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
                  onClick={() => {
                    if (isEditing) {
                      resetProfileForm();
                    }
                    setIsEditing(!isEditing);
                  }}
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
                  {/* Camera and file pickers share the same safe image pipeline. */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                      Profile Photo
                    </label>
                    <input
                      ref={avatarGalleryRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                    <input
                      ref={avatarCameraRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      capture="user"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <Button type="button" size="sm" variant="secondary" disabled={isPreparingAvatar || isSaving} onClick={() => avatarGalleryRef.current?.click()}>
                        <Upload className="w-3.5 h-3.5 mr-1.5" /> Choose photo / file
                      </Button>
                      <Button type="button" size="sm" variant="secondary" disabled={isPreparingAvatar || isSaving} onClick={() => avatarCameraRef.current?.click()}>
                        <Camera className="w-3.5 h-3.5 mr-1.5" /> Take photo
                      </Button>
                      {isPreparingAvatar && <span role="status" className="text-xs text-slate-500">Preparing photo…</span>}
                    </div>
                    <p className="text-xs text-slate-500 mb-3">JPEG, PNG, WEBP, or AVIF, up to 5 MB. The photo is cropped and compressed before saving.</p>
                    <div className="flex items-center gap-3">
                      {avatarPresets.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Choose profile avatar ${idx + 1}`}
                          onClick={() => {
                            clearAvatarPreview();
                            setPendingAvatarBlob(null);
                            setAvatarUrl(preset);
                            setSaveError(null);
                          }}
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
                      <label htmlFor="profile-full-name" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Full Name (required)
                      </label>
                      <Input
                        id="profile-full-name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        minLength={2}
                        maxLength={100}
                        autoComplete="name"
                      />
                    </div>

                    <div>
                      <label htmlFor="profile-username" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Username (required) <span aria-hidden="true">*</span></label>
                      <Input
                        id="profile-username"
                        type="text"
                        required
                        minLength={3}
                        maxLength={20}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete="username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value.toLowerCase())}
                        aria-describedby="profile-username-help"
                      />
                      <p id="profile-username-help" className="mt-1 text-[11px] text-slate-500">
                        3–20 characters, begins with a letter, maximum 4 digits. Must be unique.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="profile-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Mobile Phone Number (required)
                      </label>
                      <Input
                        id="profile-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        minLength={10}
                        maxLength={20}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="profile-email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Email Address (required)
                      </label>
                      <Input
                        id="profile-email"
                        type="email"
                        value={email}
                        readOnly
                        required
                        autoComplete="email"
                        className="bg-slate-50"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">Your verified sign-in email cannot be changed from this form.</p>
                    </div>

                    <div>
                      <label htmlFor="profile-city" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Home City (required)
                      </label>
                      <Input
                        id="profile-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                        minLength={2}
                        maxLength={80}
                        autoComplete="address-level2"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="profile-address" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Residential Address (optional)
                    </label>
                    <Input
                      id="profile-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Flat / House / Street / Area"
                      maxLength={250}
                      autoComplete="street-address"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">Optional. Only add it if you want it saved to your account.</p>
                  </div>

                  <div>
                    <label htmlFor="profile-emergency-contact" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Emergency Contact Person & Phone (optional)
                    </label>
                    <Input
                      id="profile-emergency-contact"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="e.g. Ramesh Verma (+91 94150 11223)"
                      maxLength={120}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">Optional.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label htmlFor="profile-id-type" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        ID type to carry (optional)
                      </label>
                      <select
                        id="profile-id-type"
                        value={govtIdType}
                        onChange={(e) => setGovtIdType(e.target.value)}
                        className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select an ID type</option>
                        <option value="aadhaar">Aadhaar Card</option>
                        <option value="driving_license">Driving License</option>
                        <option value="voter_id">Voter ID</option>
                        <option value="passport">Passport</option>
                      </select>
                    </div>
                    <p className="self-center text-[11px] text-slate-500">
                      SnapSlot does not store government ID numbers. Hotel staff checks your physical ID at check-in.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                    <Button type="button" variant="secondary" onClick={() => {
                      resetProfileForm();
                      setIsEditing(false);
                    }}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" isLoading={isSaving}>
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
                      Username
                    </span>
                    <p className="text-sm font-bold text-slate-900">@{username || 'Choose a username'}</p>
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
                    <p className="text-sm font-bold text-slate-900">{city}</p>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                      Address
                    </span>
                    <p className="text-xs text-slate-700">{address || 'No address added yet'}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider block mb-1">Government ID</span>
                    <p className="text-xs text-slate-700">
                      {currentUser.id_verified
                        ? 'Identity verified'
                        : currentUser.govt_id_type
                          ? `Carry your ${govtIdTypeLabel(currentUser.govt_id_type)}; hotel staff verifies it in person.`
                          : 'Hotel staff verifies a physical ID in person at check-in.'}
                    </p>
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
                      Government-issued ID is checked in person by hotel staff at check-in. SnapSlot does not collect or store the ID number in this profile.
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
