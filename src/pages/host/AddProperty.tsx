import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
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
  const [amenitiesInput, setAmenitiesInput] = useState('High-speed Wi-Fi, Air Conditioning, Power Backup, Work Desk');
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !address) return;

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
      images: [imageUrl],
      amenities,
      check_in_instructions: 'Show your booking QR code or 6-digit PIN at reception.',
      hotel_policies: ['Government ID required for all guests', 'Quiet focus hours observed'],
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
          <h1 className="text-2xl font-extrabold text-slate-900">List Your Hotel on SnapSlot</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Submit your Lucknow hotel property. It will be verified by the admin team before appearing in public searches.
          </p>
        </div>

        {submitted ? (
          <div className="p-8 bg-emerald-50 border border-emerald-200 rounded-3xl text-center space-y-3 shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Property Submitted for Approval!</h2>
            <p className="text-xs text-slate-600 font-medium">
              Your property has been saved with 'pending' status. Our Lucknow operations lead will review compliance within 24 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                Hotel / Property Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Royal Grand Suites"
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
                placeholder="e.g. 5 mins from Charbagh Station & Metro"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Lucknow Area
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
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Complete Address</label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Plot / Street / Landmark"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Highlight sound insulation, work desks, and hygiene standards..."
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
                placeholder="Wi-Fi, Air Conditioning, Power Backup"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Cover Photo URL</label>
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                required
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button type="button" variant="secondary" onClick={() => navigate('/host/dashboard')}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Submit Property for Approval
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};
