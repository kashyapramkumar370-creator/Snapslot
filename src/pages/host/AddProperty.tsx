import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, Camera, Image as ImageIcon, Upload, X, AlertCircle, Sparkles, Building2, MapPin, DollarSign 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const AddProperty: React.FC = () => {
  const navigate = useNavigate();
  const { addHotel, currentUser } = useAppStore();

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('Hazratganj');
  const [pincode, setPincode] = useState('226001');
  const [amenitiesInput, setAmenitiesInput] = useState('High-speed Wi-Fi, Air Conditioning, Power Backup, Work Desk, Attached Washroom, Clean Linens');
  const [payAtHotelAvailable, setPayAtHotelAvailable] = useState(true);
  const [commissionAgreed, setCommissionAgreed] = useState(true);
  
  // 4 Structured Photo Slots: Facade, Bedroom, Washroom, Reception
  const [photoSlots, setPhotoSlots] = useState<{
    facade: string;
    bedroom: string;
    washroom: string;
    reception: string;
    additional: string[];
  }>({
    facade: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900',
    bedroom: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900',
    washroom: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=900',
    reception: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900',
    additional: []
  });
  
  const [submitted, setSubmitted] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Hidden file input references for each of the 4 slots
  const facadeGalleryRef = useRef<HTMLInputElement>(null);
  const facadeCameraRef = useRef<HTMLInputElement>(null);
  const bedroomGalleryRef = useRef<HTMLInputElement>(null);
  const bedroomCameraRef = useRef<HTMLInputElement>(null);
  const washroomGalleryRef = useRef<HTMLInputElement>(null);
  const washroomCameraRef = useRef<HTMLInputElement>(null);
  const receptionGalleryRef = useRef<HTMLInputElement>(null);
  const receptionCameraRef = useRef<HTMLInputElement>(null);
  const additionalGalleryRef = useRef<HTMLInputElement>(null);

  // Helper to read file and update a specific slot
  const handleSlotUpload = (
    slotKey: 'facade' | 'bedroom' | 'washroom' | 'reception' | 'additional',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a valid image file (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image size should be under 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (!result) return;
      if (slotKey === 'additional') {
        setPhotoSlots(prev => ({ ...prev, additional: [...prev.additional, result] }));
      } else {
        setPhotoSlots(prev => ({ ...prev, [slotKey]: result }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeSlotImage = (slotKey: 'facade' | 'bedroom' | 'washroom' | 'reception') => {
    setPhotoSlots(prev => ({ ...prev, [slotKey]: '' }));
  };

  const removeAdditionalImage = (index: number) => {
    setPhotoSlots(prev => ({
      ...prev,
      additional: prev.additional.filter((_, idx) => idx !== index)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !address) return;
    
    // Aggregate all 4 photo options + additional into images array
    const compiledImages: string[] = [
      photoSlots.facade,
      photoSlots.bedroom,
      photoSlots.washroom,
      photoSlots.reception,
      ...photoSlots.additional
    ].filter(Boolean);

    if (compiledImages.length === 0) {
      setUploadError('Please select at least 1 photo for your property.');
      return;
    }

    const amenities = amenitiesInput.split(',').map(s => s.trim()).filter(Boolean);

    addHotel({
      host_id: currentUser?.id || 'usr-host-001',
      name,
      tagline,
      description,
      address,
      city: 'Lucknow',
      area,
      pincode,
      images: compiledImages,
      amenities,
      pay_at_hotel_available: payAtHotelAvailable,
      check_in_instructions: 'Show your booking QR code or 6-digit PIN at reception. Physical Govt ID required.',
      hotel_policies: [
        'Government ID required for all guests at check-in',
        'Pay at Hotel bookings require cash or UPI settlement directly at the desk',
        'Standard 15% SnapSlot service commission applies on all confirmed hourly deliveries'
      ],
      cancellation_policy: 'Standard SnapSlot hourly cancellation applies.'
    });

    setSubmitted(true);
    setTimeout(() => {
      navigate('/host/properties');
    }, 1500);
  };

  return (
    <DashboardLayout role="host">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Add New Hotel / Property</h1>
          <p className="text-xs text-slate-400 mt-1">
            Register your hourly hotel property with gallery photos, slot rates, and pay-at-hotel configuration.
          </p>
        </div>

        {submitted ? (
          <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-3xl p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-lg font-bold text-white">Property Submitted Successfully!</h3>
            <p className="text-xs text-emerald-300/80">
              Your property has been submitted for verification. Redirecting to your property list...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm text-slate-900">
            
            {/* Basic Info */}
            <div className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Property Identity
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Hotel / Property Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. The Grand Heritage Suites"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Tagline / Highlight
                </label>
                <Input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. 5 mins from Charbagh Station & Metro • Couple Friendly"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                    Lucknow Area / Zone
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold"
                  >
                    <option value="Hazratganj">Hazratganj</option>
                    <option value="Charbagh">Charbagh</option>
                    <option value="Gomti Nagar">Gomti Nagar</option>
                    <option value="Alambagh">Alambagh</option>
                    <option value="Aliganj">Aliganj</option>
                    <option value="Indira Nagar">Indira Nagar</option>
                    <option value="Airport Zone / Amausi">Airport Zone / Amausi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Pincode</label>
                  <Input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="226001"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Complete Physical Address</label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot / Street / Near Metro Station / Landmark"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Description & Guest Policies</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Highlight acoustic quietness for exam candidates, clean sanitised linens, work desks, and express check-in..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Amenities (comma separated)
                </label>
                <Input
                  value={amenitiesInput}
                  onChange={(e) => setAmenitiesInput(e.target.value)}
                  placeholder="Wi-Fi, Air Conditioning, Power Backup, Elevator, Attached Washroom"
                  required
                />
              </div>
            </div>

            {/* 4 Dedicated Photo Upload Options (Replacing raw URL inputs) */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    Property Photos (4 Mandatory Slots)
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    No image URLs needed! Tap <strong>Select from Gallery</strong> or take a live shot with <strong>Camera</strong>.
                  </p>
                </div>
                <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-xl w-fit">
                  4 Photo Categories
                </span>
              </div>

              {uploadError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Hidden file inputs for all 4 slots */}
              <input ref={facadeGalleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleSlotUpload('facade', e)} />
              <input ref={facadeCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleSlotUpload('facade', e)} />
              
              <input ref={bedroomGalleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleSlotUpload('bedroom', e)} />
              <input ref={bedroomCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleSlotUpload('bedroom', e)} />
              
              <input ref={washroomGalleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleSlotUpload('washroom', e)} />
              <input ref={washroomCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleSlotUpload('washroom', e)} />
              
              <input ref={receptionGalleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleSlotUpload('reception', e)} />
              <input ref={receptionCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleSlotUpload('reception', e)} />
              
              <input ref={additionalGalleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleSlotUpload('additional', e)} />

              {/* 4 Dedicated Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Slot 1: Hotel Facade / Exterior */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-100/70 px-2 py-0.5 rounded">
                        Option 1 • Cover Photo
                      </span>
                      <h3 className="text-xs font-bold text-slate-900 mt-1">Hotel Facade / Front Entrance</h3>
                    </div>
                    {photoSlots.facade ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600">Required *</span>
                    )}
                  </div>

                  {photoSlots.facade ? (
                    <div className="relative rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-200 group">
                      <img src={photoSlots.facade} alt="Facade" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => facadeGalleryRef.current?.click()}
                          className="px-2.5 py-1 bg-white text-slate-900 rounded-lg text-[11px] font-bold shadow hover:bg-slate-100"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlotImage('facade')}
                          className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold shadow hover:bg-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2">
                      <p className="text-[11px] text-slate-500">Show building exterior and signboard clearly</p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => facadeGalleryRef.current?.click()}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Gallery
                        </button>
                        <button
                          type="button"
                          onClick={() => facadeCameraRef.current?.click()}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Camera className="w-3.5 h-3.5" /> Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Slot 2: Bedroom Interior */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 bg-purple-100/70 px-2 py-0.5 rounded">
                        Option 2 • Room Photo
                      </span>
                      <h3 className="text-xs font-bold text-slate-900 mt-1">Bedroom & Clean Bed Setup</h3>
                    </div>
                    {photoSlots.bedroom ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600">Required *</span>
                    )}
                  </div>

                  {photoSlots.bedroom ? (
                    <div className="relative rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-200 group">
                      <img src={photoSlots.bedroom} alt="Bedroom" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => bedroomGalleryRef.current?.click()}
                          className="px-2.5 py-1 bg-white text-slate-900 rounded-lg text-[11px] font-bold shadow hover:bg-slate-100"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlotImage('bedroom')}
                          className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold shadow hover:bg-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2">
                      <p className="text-[11px] text-slate-500">Show neat bedding, side tables & lighting</p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => bedroomGalleryRef.current?.click()}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Gallery
                        </button>
                        <button
                          type="button"
                          onClick={() => bedroomCameraRef.current?.click()}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Camera className="w-3.5 h-3.5" /> Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Slot 3: Attached Washroom */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-600 bg-cyan-100/70 px-2 py-0.5 rounded">
                        Option 3 • Washroom Photo
                      </span>
                      <h3 className="text-xs font-bold text-slate-900 mt-1">Clean Attached Washroom</h3>
                    </div>
                    {photoSlots.washroom ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600">Required *</span>
                    )}
                  </div>

                  {photoSlots.washroom ? (
                    <div className="relative rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-200 group">
                      <img src={photoSlots.washroom} alt="Washroom" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => washroomGalleryRef.current?.click()}
                          className="px-2.5 py-1 bg-white text-slate-900 rounded-lg text-[11px] font-bold shadow hover:bg-slate-100"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlotImage('washroom')}
                          className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold shadow hover:bg-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2">
                      <p className="text-[11px] text-slate-500">Highlight sanitised sanitary ware & hot shower</p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => washroomGalleryRef.current?.click()}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Gallery
                        </button>
                        <button
                          type="button"
                          onClick={() => washroomCameraRef.current?.click()}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Camera className="w-3.5 h-3.5" /> Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Slot 4: Reception / Lobby & Common Amenities */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 bg-amber-100/70 px-2 py-0.5 rounded">
                        Option 4 • Reception & Lobby
                      </span>
                      <h3 className="text-xs font-bold text-slate-900 mt-1">Reception Counter / Waiting Lounge</h3>
                    </div>
                    {photoSlots.reception ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600">Required *</span>
                    )}
                  </div>

                  {photoSlots.reception ? (
                    <div className="relative rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-200 group">
                      <img src={photoSlots.reception} alt="Reception" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => receptionGalleryRef.current?.click()}
                          className="px-2.5 py-1 bg-white text-slate-900 rounded-lg text-[11px] font-bold shadow hover:bg-slate-100"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlotImage('reception')}
                          className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold shadow hover:bg-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2">
                      <p className="text-[11px] text-slate-500">Show reception desk, elevator, or waiting area</p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => receptionGalleryRef.current?.click()}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Gallery
                        </button>
                        <button
                          type="button"
                          onClick={() => receptionCameraRef.current?.click()}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Camera className="w-3.5 h-3.5" /> Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Extra photos if hotel has more */}
              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => additionalGalleryRef.current?.click()}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> + Add More Extra Photos (Optional)
                </button>
                {photoSlots.additional.length > 0 && (
                  <span className="text-[11px] text-slate-500 font-medium">
                    {photoSlots.additional.length} additional photo(s) added
                  </span>
                )}
              </div>

              {photoSlots.additional.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                  {photoSlots.additional.map((img, idx) => (
                    <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200">
                      <img src={img} alt="Extra" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeAdditionalImage(idx)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center text-[10px]"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pay at Hotel & Commission Transparency */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Payment & Commission Agreement
              </h2>

              <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payAtHotelAvailable}
                    onChange={(e) => setPayAtHotelAvailable(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Enable "Pay at Hotel Reception" for Guests
                    </span>
                    <span className="text-[11px] text-slate-600 block mt-0.5 leading-relaxed">
                      Guests can pay cash or UPI directly at your front desk upon arrival.
                    </span>
                  </div>
                </label>

                {payAtHotelAvailable && (
                  <div className="p-3 bg-white border border-amber-300 rounded-xl space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-center justify-between font-bold text-amber-900">
                      <span>SnapSlot Commission Rate:</span>
                      <span>15% per confirmed stay</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      For Pay at Hotel deliveries, the guest will pay 100% of the room price to your front desk. 
                      SnapSlot's 15% platform commission will be tracked in your Partner Dashboard and settled via weekly ledger.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button type="button" variant="secondary" onClick={() => navigate('/host/dashboard')}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="font-bold">
                Submit Property for Approval
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};
