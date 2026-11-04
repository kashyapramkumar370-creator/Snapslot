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
  
  // Media State: Photo Gallery / Camera / File Uploads
  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900'
  ]);
  const [submitted, setSubmitted] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Handle files selected from gallery or camera
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setUploadError('Please select image files only (PNG, JPG, JPEG, WEBP).');
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        setUploadError('Image size should be less than 8MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImages(prev => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });

    // Reset input so same file can be re-selected if removed
    e.target.value = '';
  };

  const removeImage = (indexToRemove: number) => {
    setImages(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !address) return;
    if (images.length === 0) {
      setUploadError('Please upload at least 1 property photo.');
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
      images,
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

            {/* Photos Upload: Gallery & Camera (Replacing plain URL text) */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    Property Photos & Media
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Upload clear photos from your phone gallery or take a fresh shot with your camera.
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                  {images.length} Photo{images.length !== 1 ? 's' : ''} Selected
                </span>
              </div>

              {/* Hidden file inputs */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Action Buttons: Gallery & Camera */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 border-2 border-dashed border-blue-300 hover:border-blue-500 bg-blue-50/50 hover:bg-blue-50 rounded-2xl flex items-center justify-center gap-3 transition-colors text-blue-700 font-bold text-xs"
                >
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="block text-xs font-extrabold text-blue-900">Select from Gallery</span>
                    <span className="block text-[10px] text-blue-600 font-normal">Choose one or multiple photos</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="p-4 border-2 border-dashed border-slate-300 hover:border-slate-500 bg-slate-50 hover:bg-slate-100 rounded-2xl flex items-center justify-center gap-3 transition-colors text-slate-700 font-bold text-xs"
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="block text-xs font-extrabold text-slate-900">Take Photo with Camera</span>
                    <span className="block text-[10px] text-slate-500 font-normal">Direct mobile camera capture</span>
                  </div>
                </button>
              </div>

              {uploadError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Photos Grid Preview */}
              {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {images.map((imgSrc, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                      <img src={imgSrc} alt={`Property ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center shadow-md transition-colors"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      {idx === 0 && (
                        <span className="absolute bottom-1.5 left-1.5 bg-blue-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow">
                          Cover Photo
                        </span>
                      )}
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
