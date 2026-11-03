import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Star, MapPin, BedDouble } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export const HostProperties: React.FC = () => {
  const { hotels, rooms, currentUser } = useAppStore();

  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin');

  return (
    <DashboardLayout role="host">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Your Listed Properties</h1>
            <p className="text-xs text-slate-400 mt-1">Manage listings and view approval status.</p>
          </div>

          <Link to="/host/properties/add">
            <Button variant="primary" size="sm">
              <Plus className="w-4 h-4" /> Add Property
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hostHotels.map(h => {
            const hotelRooms = rooms.filter(r => r.hotel_id === h.id);

            return (
              <div key={h.id} className="bg-[#0E1424] border border-[#1E293B] rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-44 bg-[#131B2E] relative overflow-hidden">
                    <img src={h.images[0]} alt={h.name} className="w-full h-full object-cover" />
                    <div className="absolute top-3 right-3">
                      <Badge variant={h.status === 'approved' ? 'emerald' : h.status === 'pending' ? 'amber' : 'rose'}>
                        {h.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-blue-400" />
                      <span>{h.address}, {h.area}</span>
                    </div>
                    <h3 className="text-base font-bold text-white">{h.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{h.description}</p>
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-[#1E293B] mt-4 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <BedDouble className="w-4 h-4 text-cyan-400" />
                    <span>{hotelRooms.length} Rooms configured</span>
                  </span>
                  <Link to={`/hotel/${h.id}`} className="text-blue-400 font-semibold hover:underline">
                    View Live Page →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
