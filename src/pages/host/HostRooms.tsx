import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BedDouble, Plus, CheckCircle2, Upload, Camera, ImageIcon } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const HostRooms: React.FC = () => {
  const { hotels, rooms, currentUser, updateRoom } = useAppStore();
  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin');
  const hotelIds = hostHotels.map(h => h.id);
  const hostRooms = rooms.filter(r => hotelIds.includes(r.hotel_id));

  return (
    <DashboardLayout role="host">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Room Inventory & Rates</h1>
            <p className="text-xs text-slate-400 mt-1">
              Configure room capacities, hourly tariffs (2h, 4h, 6h, 12h), and active status.
            </p>
          </div>

          <Link to="/host/rooms/add">
            <Button variant="primary" size="sm">
              <Plus className="w-4 h-4" /> Add Room Type
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hostRooms.map(r => (
            <div key={r.id} className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">{r.name}</h3>
                  <p className="text-xs text-slate-400">{r.room_type} • {r.bed_type} • {r.capacity} Guests</p>
                </div>
                <button
                  onClick={() => updateRoom(r.id, { is_active: !r.is_active })}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    r.is_active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {r.is_active ? 'Active' : 'Paused'}
                </button>
              </div>

              {/* Hourly Tariffs */}
              <div className="p-3 bg-[#131B2E] border border-[#1E293B] rounded-xl grid grid-cols-4 gap-2 text-center text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">2 Hours</span>
                  <span className="text-white font-bold">{formatCurrency(r.hourly_rates.hours_2 || 0)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">4 Hours</span>
                  <span className="text-white font-bold">{formatCurrency(r.hourly_rates.hours_4 || 0)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">6 Hours</span>
                  <span className="text-white font-bold">{formatCurrency(r.hourly_rates.hours_6 || 0)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">12 Hours</span>
                  <span className="text-white font-bold">{formatCurrency(r.hourly_rates.hours_12 || 0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-[#1E293B]">
                <span>Total Units: <strong className="text-white">{r.total_inventory} rooms</strong></span>
                <span>Created {new Date(r.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export const AddRoom: React.FC = () => {
  const navigate = useNavigate();
  const { hotels, addRoom, currentUser } = useAppStore();
  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin');

  const [hotelId, setHotelId] = useState(hostHotels[0]?.id || '');
  const [name, setName] = useState('');
  const [roomType, setRoomType] = useState('Deluxe Studio');
  const [bedType, setBedType] = useState('Queen Bed');
  const [capacity, setCapacity] = useState(2);
  const [totalInventory, setTotalInventory] = useState(5);
  const [rate2, setRate2] = useState(399);
  const [rate4, setRate4] = useState(699);
  const [rate6, setRate6] = useState(999);
  const [rate12, setRate12] = useState(1599);
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900');
  const roomGalleryRef = useRef<HTMLInputElement>(null);
  const roomCameraRef = useRef<HTMLInputElement>(null);

  const handleRoomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) setImageUrl(result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !hotelId) return;

    addRoom({
      hotel_id: hotelId,
      name,
      room_type: roomType,
      capacity,
      bed_type: bedType,
      images: [imageUrl],
      amenities: ['Air Conditioning', 'High Speed Wi-Fi', 'Work Desk', 'Attached Shower'],
      hourly_rates: {
        hours_2: Number(rate2),
        hours_4: Number(rate4),
        hours_6: Number(rate6),
        hours_12: Number(rate12)
      },
      total_inventory: Number(totalInventory),
      is_active: true
    });

    navigate('/host/rooms');
  };

  return (
    <DashboardLayout role="host">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Add Room Type & Set Tariffs</h1>
          <p className="text-xs text-slate-400 mt-1">Configure slot pricing for each duration tier.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#0E1424] border border-[#1E293B] rounded-3xl p-6 sm:p-8 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Select Hotel</label>
            <select
              value={hotelId}
              onChange={(e) => setHotelId(e.target.value)}
              className="w-full bg-[#131B2E] border border-[#1E293B] rounded-lg px-3 py-2 text-xs text-white"
            >
              {hostHotels.map(h => (
                <option key={h.id} value={h.id}>{h.name} ({h.area})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Room Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Executive Focus Suite" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Bed Configuration</label>
              <Input value={bedType} onChange={(e) => setBedType(e.target.value)} placeholder="King Bed" required />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Total Room Count</label>
              <Input type="number" min={1} value={totalInventory} onChange={(e) => setTotalInventory(Number(e.target.value))} required />
            </div>
          </div>

          {/* Hourly Rates Grid */}
          <div className="space-y-2 pt-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              Set Hourly Rates (INR)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">2 Hours</label>
                <Input type="number" value={rate2} onChange={(e) => setRate2(Number(e.target.value))} required />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">4 Hours</label>
                <Input type="number" value={rate4} onChange={(e) => setRate4(Number(e.target.value))} required />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">6 Hours</label>
                <Input type="number" value={rate6} onChange={(e) => setRate6(Number(e.target.value))} required />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">12 Hours</label>
                <Input type="number" value={rate12} onChange={(e) => setRate12(Number(e.target.value))} required />
              </div>
            </div>
          </div>

          {/* Room Photo Upload: Gallery or Camera (No URL required) */}
          <div className="space-y-2 pt-2 border-t border-[#1E293B]">
            <label className="block text-xs font-semibold uppercase text-slate-400">Room Photo</label>
            
            <input ref={roomGalleryRef} type="file" accept="image/*" className="hidden" onChange={handleRoomImageUpload} />
            <input ref={roomCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleRoomImageUpload} />

            <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#131B2E] p-4 rounded-xl border border-[#1E293B]">
              <div className="w-28 h-20 rounded-lg overflow-hidden border border-[#1E293B] shrink-0 bg-slate-900">
                <img src={imageUrl} alt="Room" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-1.5 flex-1">
                <p className="text-xs text-slate-300 font-medium">Select photo from your gallery or capture using camera.</p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => roomGalleryRef.current?.click()} className="text-xs">
                    <Upload className="w-3.5 h-3.5 mr-1" /> Select from Gallery
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => roomCameraRef.current?.click()} className="text-xs">
                    <Camera className="w-3.5 h-3.5 mr-1" /> Camera
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E293B] flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => navigate('/host/rooms')}>Cancel</Button>
            <Button type="submit" variant="primary">Save & Activate Room</Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
