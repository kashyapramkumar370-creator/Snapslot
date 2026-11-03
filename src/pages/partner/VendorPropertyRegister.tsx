import React, { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  FileText,
  Bed,
  Gift,
  Check,
  ChevronRight,
  ChevronLeft,
  Upload,
  X,
  Sparkles,
  Phone,
  Mail,
  Globe,
  Hash,
} from 'lucide-react';
import { useAppStore } from '@/services/store';

/* ───────────────────────── types ───────────────────────── */

interface HourlyRates {
  threeHours: string;
  sixHours: string;
  nineHours: string;
  twelveHours: string;
  fullDay: string;
}

interface AddOns {
  roomDecoration: boolean;
  candleLightDinner: boolean;
  welcomeDrink: boolean;
  breakfastIncluded: boolean;
  buffetPackage: boolean;
  spaWellness: boolean;
}

interface VendorPropertyForm {
  /* step 1 */
  propertyName: string;
  propertyType: string;
  ownerFullName: string;
  ownerMobile: string;
  receptionNumber: string;
  email: string;
  landline: string;
  /* step 2 */
  city: string;
  locality: string;
  fullAddress: string;
  pincode: string;
  nearestLandmark: string;
  googleBusinessLink: string;
  /* step 3 */
  gstNumber: string;
  panNumber: string;
  gstCertFile: File | null;
  panCardFile: File | null;
  propertyImages: File[];
  /* step 4 */
  overnightRate: string;
  hourlyRates: HourlyRates;
  /* step 5 */
  addOns: AddOns;
}

const INITIAL_FORM: VendorPropertyForm = {
  propertyName: '',
  propertyType: '',
  ownerFullName: '',
  ownerMobile: '',
  receptionNumber: '',
  email: '',
  landline: '',
  city: '',
  locality: '',
  fullAddress: '',
  pincode: '',
  nearestLandmark: '',
  googleBusinessLink: '',
  gstNumber: '',
  panNumber: '',
  gstCertFile: null,
  panCardFile: null,
  propertyImages: [],
  overnightRate: '',
  hourlyRates: {
    threeHours: '',
    sixHours: '',
    nineHours: '',
    twelveHours: '',
    fullDay: '',
  },
  addOns: {
    roomDecoration: false,
    candleLightDinner: false,
    welcomeDrink: false,
    breakfastIncluded: false,
    buffetPackage: false,
    spaWellness: false,
  },
};

const STEPS = [
  { label: 'Basic Info', icon: Building2 },
  { label: 'Location', icon: MapPin },
  { label: 'Legal & Docs', icon: FileText },
  { label: 'Rooms & Rates', icon: Bed },
  { label: 'Add-ons', icon: Gift },
] as const;

const PROPERTY_TYPES = ['Hotel', 'Home', 'Apartment', 'Resort', 'Villa'];

/* ───────────────────────── helpers ───────────────────────── */

const inputBase =
  'w-full rounded-lg border border-[#E8E5DD] bg-white px-4 py-3 text-[#252923] placeholder:text-[#78816B]/60 focus:border-[#C47759] focus:ring-2 focus:ring-[#C47759]/20 outline-none transition-all text-sm';

const labelBase = 'block text-sm font-medium text-[#252923] mb-1.5';

const Field: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}> = ({ label, required, children, hint }) => (
  <div>
    <label className={labelBase}>
      {label}
      {required && <span className="text-[#C47759] ml-0.5">*</span>}
    </label>
    {children}
    {hint && <p className="mt-1 text-xs text-[#78816B]">{hint}</p>}
  </div>
);

/* ───────────────────── file drop zone ───────────────────── */

const FileDropZone: React.FC<{
  label: string;
  accept: string;
  multiple?: boolean;
  files: File | File[] | null;
  onFiles: (files: FileList) => void;
  onRemove: (index?: number) => void;
  maxFiles?: number;
}> = ({ label, accept, multiple, files, onFiles, onRemove, maxFiles }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) onFiles(e.target.files);
    e.target.value = '';
  };

  const fileList: File[] = Array.isArray(files)
    ? files
    : files
    ? [files]
    : [];

  return (
    <div>
      <label className={labelBase}>{label}</label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
          dragOver
            ? 'border-[#C47759] bg-[#C47759]/5'
            : 'border-[#E8E5DD] bg-white hover:border-[#78816B]'
        }`}
      >
        <Upload className="mx-auto mb-2 h-6 w-6 text-[#78816B]" />
        <p className="text-sm text-[#78816B]">
          Drag & drop or{' '}
          <span className="font-medium text-[#C47759]">browse files</span>
        </p>
        {maxFiles && (
          <p className="mt-1 text-xs text-[#78816B]/70">
            Up to {maxFiles} files
          </p>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={handleChange}
        />
      </div>

      {fileList.length > 0 && (
        <div className="mt-3 space-y-2">
          {fileList.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="flex items-center justify-between rounded-md bg-[#E8E5DD]/60 px-3 py-2 text-sm"
            >
              <span className="truncate text-[#252923]">{f.name}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(multiple ? i : undefined);
                }}
                className="ml-2 rounded-full p-0.5 text-[#78816B] hover:bg-[#C47759]/10 hover:text-[#C47759] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <p className="text-xs text-[#78816B] italic">
            📌 Demo mode — files are displayed only and won't be uploaded.
          </p>
        </div>
      )}
    </div>
  );
};

/* ────────────────── toggle switch ────────────────── */

const Toggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  emoji: string;
}> = ({ checked, onChange, label, emoji }) => (
  <button
    type="button"
    onClick={onChange}
    className={`flex w-full items-center justify-between rounded-xl border px-5 py-4 transition-all ${
      checked
        ? 'border-[#C47759] bg-[#C47759]/5 shadow-sm'
        : 'border-[#E8E5DD] bg-white hover:border-[#78816B]'
    }`}
  >
    <span className="flex items-center gap-3 text-sm font-medium text-[#252923]">
      <span className="text-xl">{emoji}</span>
      {label}
    </span>
    <div
      className={`relative h-6 w-11 rounded-full transition-colors ${
        checked ? 'bg-[#C47759]' : 'bg-[#E8E5DD]'
      }`}
    >
      <div
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </div>
  </button>
);

/* ═══════════════════════ MAIN COMPONENT ═══════════════════════ */

export const VendorPropertyRegister: React.FC = () => {
  const { addHotel, currentUser } = useAppStore();
  const [form, setForm] = useState<VendorPropertyForm>(INITIAL_FORM);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showReview, setShowReview] = useState(false);

  /* ── generic updaters ── */

  const set = <K extends keyof VendorPropertyForm>(
    key: K,
    value: VendorPropertyForm[K],
  ) => {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((e) => {
      const n = { ...e };
      delete n[key as string];
      return n;
    });
  };

  const setRate = (key: keyof HourlyRates, value: string) =>
    setForm((p) => ({
      ...p,
      hourlyRates: { ...p.hourlyRates, [key]: value },
    }));

  const toggleAddon = (key: keyof AddOns) =>
    setForm((p) => ({
      ...p,
      addOns: { ...p.addOns, [key]: !p.addOns[key] },
    }));

  /* ── validation ── */

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (step === 0) {
      if (!form.propertyName.trim()) e.propertyName = 'Required';
      if (!form.propertyType) e.propertyType = 'Required';
      if (!form.ownerFullName.trim()) e.ownerFullName = 'Required';
      if (!form.ownerMobile.trim()) e.ownerMobile = 'Required';
      else if (!/^\d{10}$/.test(form.ownerMobile.trim()))
        e.ownerMobile = 'Enter a valid 10‑digit number';
      if (!form.receptionNumber.trim()) e.receptionNumber = 'Required';
      if (!form.email.trim()) e.email = 'Required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
        e.email = 'Enter a valid email';
    }
    if (step === 1) {
      if (!form.city.trim()) e.city = 'Required';
      if (!form.locality.trim()) e.locality = 'Required';
      if (!form.fullAddress.trim()) e.fullAddress = 'Required';
      if (!form.pincode.trim()) e.pincode = 'Required';
      else if (!/^\d{6}$/.test(form.pincode.trim()))
        e.pincode = 'Enter a valid 6‑digit pincode';
      if (!form.nearestLandmark.trim()) e.nearestLandmark = 'Required';
    }
    if (step === 2) {
      if (!form.panNumber.trim()) e.panNumber = 'Required';
      else if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(form.panNumber.trim().toUpperCase()))
        e.panNumber = 'Enter a valid PAN (e.g. ABCDE1234F)';
    }
    if (step === 3) {
      if (!form.overnightRate.trim()) e.overnightRate = 'Required';
      if (!form.hourlyRates.threeHours.trim()) e['hourlyRates.threeHours'] = 'Required';
      if (!form.hourlyRates.sixHours.trim()) e['hourlyRates.sixHours'] = 'Required';
      if (!form.hourlyRates.nineHours.trim()) e['hourlyRates.nineHours'] = 'Required';
      if (!form.hourlyRates.twelveHours.trim()) e['hourlyRates.twelveHours'] = 'Required';
      if (!form.hourlyRates.fullDay.trim()) e['hourlyRates.fullDay'] = 'Required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (!validate()) return;
    if (step === 4) {
      setShowReview(true);
    } else {
      setStep((s) => s + 1);
    }
  };

  const prev = () => {
    if (showReview) {
      setShowReview(false);
    } else {
      setStep((s) => Math.max(0, s - 1));
    }
  };

  const goToStep = (i: number) => {
    if (i < step) {
      setShowReview(false);
      setStep(i);
    }
  };

  const handleSubmit = () => {
    addHotel({
      host_id: currentUser?.id || 'usr-host-new',
      name: form.propertyName || 'New Partner Property',
      tagline: `${form.propertyType || 'Hotel'} in ${form.locality || 'Prime Locality'}, ${form.city || 'Lucknow'}`,
      description: `Verified short-duration stay property located in ${form.locality}, ${form.city}. Landmark: ${form.nearestLandmark || 'Central Area'}. Contact: ${form.receptionNumber}.`,
      address: form.fullAddress || `${form.locality}, ${form.city}`,
      city: form.city || 'Lucknow',
      area: form.locality || 'Central',
      pincode: form.pincode || '226001',
      images: form.propertyImages.length > 0 
        ? form.propertyImages.map(f => URL.createObjectURL(f)) 
        : ['https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900&auto=format&fit=crop&q=80'],
      amenities: [
        'High-Speed Wi-Fi',
        'Air Conditioning',
        'Clean Linen',
        'Power Backup',
        ...(form.addOns.breakfastIncluded ? ['Complimentary Breakfast'] : []),
        ...(form.addOns.spaWellness ? ['Spa & Wellness'] : []),
        ...(form.addOns.welcomeDrink ? ['Welcome Drink'] : []),
        ...(form.addOns.roomDecoration ? ['Room Decoration'] : []),
        ...(form.addOns.buffetPackage ? ['Buffet Package'] : [])
      ],
      check_in_instructions: 'Show your SnapSlot SecurePass QR or 6-digit PIN at reception.',
      hotel_policies: [
        'Original Government ID required for all adult guests at check-in.',
        'Standard check-in/check-out timing buffers applied.'
      ],
      cancellation_policy: 'Standard SnapSlot hourly cancellation policy.'
    });
    setSubmitted(true);
  };

  /* ── error helper ── */
  const err = (key: string) =>
    errors[key] ? (
      <p className="mt-1 text-xs text-red-500">{errors[key]}</p>
    ) : null;

  /* ═══════════════════ STEP RENDERERS ═══════════════════ */

  const renderStep0 = () => (
    <div className="space-y-5">
      <div className="flex items-center gap-2 mb-2">
        <Building2 className="h-5 w-5 text-[#C47759]" />
        <h2 className="text-lg font-semibold text-[#252923]">
          Basic & Contact Details
        </h2>
      </div>

      <Field label="Property Name" required>
        <input
          className={inputBase}
          placeholder="e.g. The Grand Palace"
          value={form.propertyName}
          onChange={(e) => set('propertyName', e.target.value)}
        />
        {err('propertyName')}
      </Field>

      <Field label="Property Type" required>
        <select
          className={`${inputBase} appearance-none`}
          value={form.propertyType}
          onChange={(e) => set('propertyType', e.target.value)}
        >
          <option value="">Select type…</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        {err('propertyType')}
      </Field>

      <Field label="Owner Full Name" required>
        <input
          className={inputBase}
          placeholder="Full legal name"
          value={form.ownerFullName}
          onChange={(e) => set('ownerFullName', e.target.value)}
        />
        {err('ownerFullName')}
      </Field>

      <Field label="Owner Mobile Number" required>
        <div className="flex">
          <span className="inline-flex items-center rounded-l-lg border border-r-0 border-[#E8E5DD] bg-[#E8E5DD]/40 px-3 text-sm text-[#78816B]">
            <Phone className="mr-1.5 h-4 w-4" /> +91
          </span>
          <input
            className={`${inputBase} rounded-l-none`}
            type="tel"
            maxLength={10}
            placeholder="9876543210"
            value={form.ownerMobile}
            onChange={(e) =>
              set('ownerMobile', e.target.value.replace(/\D/g, ''))
            }
          />
        </div>
        {err('ownerMobile')}
      </Field>

      <Field label="Reception / Front Desk Number" required>
        <div className="flex">
          <span className="inline-flex items-center rounded-l-lg border border-r-0 border-[#E8E5DD] bg-[#E8E5DD]/40 px-3 text-sm text-[#78816B]">
            <Phone className="mr-1.5 h-4 w-4" /> +91
          </span>
          <input
            className={`${inputBase} rounded-l-none`}
            type="tel"
            placeholder="Front desk number"
            value={form.receptionNumber}
            onChange={(e) =>
              set('receptionNumber', e.target.value.replace(/\D/g, ''))
            }
          />
        </div>
        {err('receptionNumber')}
      </Field>

      <Field label="Email Address" required>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78816B]" />
          <input
            className={`${inputBase} pl-10`}
            type="email"
            placeholder="you@hotel.com"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
          />
        </div>
        {err('email')}
      </Field>

      <Field label="Landline" hint="Optional">
        <input
          className={inputBase}
          type="tel"
          placeholder="Landline number"
          value={form.landline}
          onChange={(e) => set('landline', e.target.value)}
        />
      </Field>
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-5">
      <div className="flex items-center gap-2 mb-2">
        <MapPin className="h-5 w-5 text-[#C47759]" />
        <h2 className="text-lg font-semibold text-[#252923]">
          Location Details
        </h2>
      </div>

      <Field label="City" required>
        <input
          className={inputBase}
          placeholder="e.g. Mumbai"
          value={form.city}
          onChange={(e) => set('city', e.target.value)}
        />
        {err('city')}
      </Field>

      <Field label="Locality / Area" required>
        <input
          className={inputBase}
          placeholder="e.g. Bandra West"
          value={form.locality}
          onChange={(e) => set('locality', e.target.value)}
        />
        {err('locality')}
      </Field>

      <Field label="Full Address" required>
        <textarea
          className={`${inputBase} min-h-[100px] resize-y`}
          placeholder="Street address, building name, floor…"
          value={form.fullAddress}
          onChange={(e) => set('fullAddress', e.target.value)}
        />
        {err('fullAddress')}
      </Field>

      <Field label="Pincode" required>
        <div className="relative">
          <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78816B]" />
          <input
            className={`${inputBase} pl-10`}
            maxLength={6}
            placeholder="400050"
            value={form.pincode}
            onChange={(e) =>
              set('pincode', e.target.value.replace(/\D/g, ''))
            }
          />
        </div>
        {err('pincode')}
      </Field>

      <Field label="Nearest Landmark" required>
        <input
          className={inputBase}
          placeholder="e.g. Near City Mall"
          value={form.nearestLandmark}
          onChange={(e) => set('nearestLandmark', e.target.value)}
        />
        {err('nearestLandmark')}
      </Field>

      <Field label="Google Business Profile Link" hint="Optional">
        <div className="relative">
          <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78816B]" />
          <input
            className={`${inputBase} pl-10`}
            type="url"
            placeholder="https://g.page/your-property"
            value={form.googleBusinessLink}
            onChange={(e) => set('googleBusinessLink', e.target.value)}
          />
        </div>
      </Field>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-5">
      <div className="flex items-center gap-2 mb-2">
        <FileText className="h-5 w-5 text-[#C47759]" />
        <h2 className="text-lg font-semibold text-[#252923]">
          Legal & Verification
        </h2>
      </div>

      <Field label="GST Number" hint="Optional">
        <input
          className={inputBase}
          placeholder="22AAAAA0000A1Z5"
          value={form.gstNumber}
          onChange={(e) => set('gstNumber', e.target.value.toUpperCase())}
        />
      </Field>

      <Field label="PAN Number" required>
        <input
          className={inputBase}
          placeholder="ABCDE1234F"
          maxLength={10}
          value={form.panNumber}
          onChange={(e) => set('panNumber', e.target.value.toUpperCase())}
        />
        {err('panNumber')}
      </Field>

      <FileDropZone
        label="GST Certificate Upload"
        accept="image/*,.pdf"
        files={form.gstCertFile}
        onFiles={(fl) => set('gstCertFile', fl[0])}
        onRemove={() => set('gstCertFile', null)}
      />

      <FileDropZone
        label="PAN Card Upload"
        accept="image/*,.pdf"
        files={form.panCardFile}
        onFiles={(fl) => set('panCardFile', fl[0])}
        onRemove={() => set('panCardFile', null)}
      />

      <FileDropZone
        label="Property Images (up to 20)"
        accept="image/*"
        multiple
        maxFiles={20}
        files={form.propertyImages}
        onFiles={(fl) =>
          set(
            'propertyImages',
            [...form.propertyImages, ...Array.from(fl)].slice(0, 20),
          )
        }
        onRemove={(i) =>
          set(
            'propertyImages',
            form.propertyImages.filter((_, idx) => idx !== i),
          )
        }
      />
    </div>
  );

  const renderStep3 = () => {
    const rateField = (
      label: string,
      key: keyof HourlyRates,
    ) => (
      <Field label={label} required key={key}>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-[#78816B]">
            ₹
          </span>
          <input
            className={`${inputBase} pl-8`}
            type="number"
            min={0}
            placeholder="0"
            value={form.hourlyRates[key]}
            onChange={(e) => setRate(key, e.target.value)}
          />
        </div>
        {err(`hourlyRates.${key}`)}
      </Field>
    );

    return (
      <div className="space-y-5">
        <div className="flex items-center gap-2 mb-2">
          <Bed className="h-5 w-5 text-[#C47759]" />
          <h2 className="text-lg font-semibold text-[#252923]">
            Room & Package Configuration
          </h2>
        </div>

        <Field label="Overnight Rate" required>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-[#78816B]">
              ₹
            </span>
            <input
              className={`${inputBase} pl-8`}
              type="number"
              min={0}
              placeholder="0"
              value={form.overnightRate}
              onChange={(e) => set('overnightRate', e.target.value)}
            />
          </div>
          {err('overnightRate')}
        </Field>

        <div className="rounded-xl border border-[#E8E5DD] bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#252923]">
            Hourly Rate Table
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {rateField('3 Hours Rate', 'threeHours')}
            {rateField('6 Hours Rate', 'sixHours')}
            {rateField('9 Hours Rate', 'nineHours')}
            {rateField('12 Hours Rate', 'twelveHours')}
          </div>
          {rateField('24 Hours / Full Day Rate', 'fullDay')}
        </div>
      </div>
    );
  };

  const renderStep4 = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Gift className="h-5 w-5 text-[#C47759]" />
        <h2 className="text-lg font-semibold text-[#252923]">
          Add-on Packages
        </h2>
      </div>
      <p className="text-sm text-[#78816B]">
        Toggle the services your property offers.
      </p>

      <div className="space-y-3">
        <Toggle
          emoji="🎨"
          label="Room Decoration"
          checked={form.addOns.roomDecoration}
          onChange={() => toggleAddon('roomDecoration')}
        />
        <Toggle
          emoji="🕯️"
          label="Candle Light Dinner"
          checked={form.addOns.candleLightDinner}
          onChange={() => toggleAddon('candleLightDinner')}
        />
        <Toggle
          emoji="🥂"
          label="Welcome Drink"
          checked={form.addOns.welcomeDrink}
          onChange={() => toggleAddon('welcomeDrink')}
        />
        <Toggle
          emoji="🍳"
          label="Breakfast Included"
          checked={form.addOns.breakfastIncluded}
          onChange={() => toggleAddon('breakfastIncluded')}
        />
        <Toggle
          emoji="🍽️"
          label="Buffet Package"
          checked={form.addOns.buffetPackage}
          onChange={() => toggleAddon('buffetPackage')}
        />
        <Toggle
          emoji="💆"
          label="Spa & Wellness"
          checked={form.addOns.spaWellness}
          onChange={() => toggleAddon('spaWellness')}
        />
      </div>
    </div>
  );

  /* ═══════════════════ REVIEW ═══════════════════ */

  const ReviewRow: React.FC<{ label: string; value: string }> = ({
    label,
    value,
  }) =>
    value ? (
      <div className="flex flex-col sm:flex-row sm:items-start gap-0.5 sm:gap-2 py-2 border-b border-[#E8E5DD]/60 last:border-0">
        <span className="text-xs font-medium text-[#78816B] sm:w-44 shrink-0">
          {label}
        </span>
        <span className="text-sm text-[#252923] break-all">{value}</span>
      </div>
    ) : null;

  const renderReview = () => {
    const enabledAddons = (
      Object.entries(form.addOns) as [keyof AddOns, boolean][]
    )
      .filter(([, v]) => v)
      .map(([k]) => {
        const map: Record<keyof AddOns, string> = {
          roomDecoration: '🎨 Room Decoration',
          candleLightDinner: '🕯️ Candle Light Dinner',
          welcomeDrink: '🥂 Welcome Drink',
          breakfastIncluded: '🍳 Breakfast Included',
          buffetPackage: '🍽️ Buffet Package',
          spaWellness: '💆 Spa & Wellness',
        };
        return map[k];
      });

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-[#C47759]" />
          <h2 className="text-lg font-semibold text-[#252923]">
            Review & Submit
          </h2>
        </div>

        {/* Section: Basic */}
        <div className="rounded-xl border border-[#E8E5DD] bg-white p-5">
          <h3 className="text-sm font-bold text-[#78816B] uppercase tracking-wide mb-3">
            Basic & Contact
          </h3>
          <ReviewRow label="Property Name" value={form.propertyName} />
          <ReviewRow label="Type" value={form.propertyType} />
          <ReviewRow label="Owner" value={form.ownerFullName} />
          <ReviewRow label="Mobile" value={`+91 ${form.ownerMobile}`} />
          <ReviewRow label="Reception" value={form.receptionNumber} />
          <ReviewRow label="Email" value={form.email} />
          {form.landline && (
            <ReviewRow label="Landline" value={form.landline} />
          )}
        </div>

        {/* Section: Location */}
        <div className="rounded-xl border border-[#E8E5DD] bg-white p-5">
          <h3 className="text-sm font-bold text-[#78816B] uppercase tracking-wide mb-3">
            Location
          </h3>
          <ReviewRow label="City" value={form.city} />
          <ReviewRow label="Locality" value={form.locality} />
          <ReviewRow label="Address" value={form.fullAddress} />
          <ReviewRow label="Pincode" value={form.pincode} />
          <ReviewRow label="Landmark" value={form.nearestLandmark} />
          {form.googleBusinessLink && (
            <ReviewRow label="Google Profile" value={form.googleBusinessLink} />
          )}
        </div>

        {/* Section: Legal */}
        <div className="rounded-xl border border-[#E8E5DD] bg-white p-5">
          <h3 className="text-sm font-bold text-[#78816B] uppercase tracking-wide mb-3">
            Legal & Docs
          </h3>
          {form.gstNumber && (
            <ReviewRow label="GST Number" value={form.gstNumber} />
          )}
          <ReviewRow label="PAN Number" value={form.panNumber} />
          <ReviewRow
            label="GST Certificate"
            value={form.gstCertFile?.name ?? '—'}
          />
          <ReviewRow
            label="PAN Card"
            value={form.panCardFile?.name ?? '—'}
          />
          <ReviewRow
            label="Property Images"
            value={
              form.propertyImages.length
                ? `${form.propertyImages.length} file(s)`
                : '—'
            }
          />
        </div>

        {/* Section: Rates */}
        <div className="rounded-xl border border-[#E8E5DD] bg-white p-5">
          <h3 className="text-sm font-bold text-[#78816B] uppercase tracking-wide mb-3">
            Room & Rates
          </h3>
          <ReviewRow
            label="Overnight Rate"
            value={`₹${form.overnightRate}`}
          />
          <ReviewRow
            label="3 Hours"
            value={`₹${form.hourlyRates.threeHours}`}
          />
          <ReviewRow
            label="6 Hours"
            value={`₹${form.hourlyRates.sixHours}`}
          />
          <ReviewRow
            label="9 Hours"
            value={`₹${form.hourlyRates.nineHours}`}
          />
          <ReviewRow
            label="12 Hours"
            value={`₹${form.hourlyRates.twelveHours}`}
          />
          <ReviewRow
            label="24 Hours / Full Day"
            value={`₹${form.hourlyRates.fullDay}`}
          />
        </div>

        {/* Section: Add-ons */}
        <div className="rounded-xl border border-[#E8E5DD] bg-white p-5">
          <h3 className="text-sm font-bold text-[#78816B] uppercase tracking-wide mb-3">
            Add-ons
          </h3>
          {enabledAddons.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {enabledAddons.map((a) => (
                <span
                  key={a}
                  className="inline-block rounded-full bg-[#C47759]/10 px-3 py-1 text-sm text-[#C47759] font-medium"
                >
                  {a}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#78816B]">None selected</p>
          )}
        </div>
      </div>
    );
  };

  /* ═══════════════════ SUCCESS ═══════════════════ */

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        {/* confetti CSS animation */}
        <style>{`
          @keyframes confetti-fall {
            0%   { transform: translateY(-100vh) rotate(0deg); opacity: 1; }
            100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
          }
          .confetti-piece {
            position: fixed;
            width: 10px;
            height: 10px;
            top: -10px;
            animation: confetti-fall linear forwards;
          }
        `}</style>

        {/* confetti pieces */}
        {Array.from({ length: 40 }).map((_, i) => {
          const colors = ['#C47759', '#78816B', '#E8E5DD', '#252923', '#f59e0b', '#ec4899'];
          const size = 6 + Math.random() * 10;
          return (
            <div
              key={i}
              className="confetti-piece"
              style={{
                left: `${Math.random() * 100}%`,
                width: size,
                height: size * (0.4 + Math.random() * 0.6),
                backgroundColor: colors[i % colors.length],
                borderRadius: Math.random() > 0.5 ? '50%' : '2px',
                animationDuration: `${2 + Math.random() * 3}s`,
                animationDelay: `${Math.random() * 2}s`,
              }}
            />
          );
        })}

        <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-xl border border-[#E8E5DD]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#78816B]/10">
            <Sparkles className="h-8 w-8 text-[#C47759]" />
          </div>
          <h1 className="text-2xl font-bold text-[#252923] mb-2">
            🎉 Congratulations!
          </h1>
          <p className="text-base font-semibold text-[#252923] mb-1">
            {form.propertyName}
          </p>
          <p className="text-sm text-[#78816B] mb-6 max-w-sm mx-auto">
            Your property has been submitted for verification! Our team will
            review and contact you within 48 hours.
          </p>
          <Link
            to="/host/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-[#C47759] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#b5664a] transition-colors"
          >
            Go to Dashboard
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  /* ═══════════════════ MAIN LAYOUT ═══════════════════ */

  const stepRenderers = [
    renderStep0,
    renderStep1,
    renderStep2,
    renderStep3,
    renderStep4,
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* top bar */}
      <div className="bg-white border-b border-[#E8E5DD]">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:py-5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#252923] flex items-center gap-2">
            <Building2 className="h-6 w-6 text-[#C47759]" />
            Register Your Property
          </h1>
          <p className="mt-1 text-sm text-[#78816B]">
            Complete all steps to list your property on SnapSlot.
          </p>
        </div>
      </div>

      {/* stepper */}
      <div className="bg-white border-b border-[#E8E5DD] sticky top-0 z-20">
        <div className="mx-auto max-w-3xl px-4 py-3 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[500px]">
            {STEPS.map((s, i) => {
              const completed = i < step;
              const active = i === step && !showReview;
              const Icon = s.icon;

              return (
                <React.Fragment key={s.label}>
                  {i > 0 && (
                    <div
                      className={`flex-1 h-0.5 mx-1.5 rounded-full transition-colors ${
                        i <= step ? 'bg-[#78816B]' : 'bg-[#E8E5DD]'
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    disabled={!completed && !active}
                    onClick={() => goToStep(i)}
                    className={`flex flex-col items-center gap-1 transition-colors ${
                      completed
                        ? 'cursor-pointer text-[#78816B]'
                        : active
                        ? 'text-[#C47759]'
                        : 'text-[#E8E5DD] cursor-default'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        completed
                          ? 'bg-[#78816B] text-white'
                          : active
                          ? 'bg-[#C47759] text-white'
                          : showReview
                          ? 'bg-[#78816B] text-white'
                          : 'bg-[#E8E5DD] text-[#78816B]'
                      }`}
                    >
                      {completed || showReview ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </span>
                    <span className="text-[10px] sm:text-xs font-medium whitespace-nowrap">
                      {s.label}
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* form body */}
      <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <div className="rounded-2xl border border-[#E8E5DD] bg-white p-5 sm:p-8 shadow-sm">
          {showReview ? renderReview() : stepRenderers[step]()}
        </div>

        {/* navigation buttons */}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={prev}
            disabled={step === 0 && !showReview}
            className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-3 text-sm font-semibold transition-colors ${
              step === 0 && !showReview
                ? 'invisible'
                : 'border border-[#E8E5DD] bg-white text-[#252923] hover:bg-[#E8E5DD]/50'
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          {showReview ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C47759] px-7 py-3 text-sm font-semibold text-white shadow hover:bg-[#b5664a] transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              Submit Property
            </button>
          ) : (
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C47759] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#b5664a] transition-colors"
            >
              {step === 4 ? 'Review' : 'Next'}
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
