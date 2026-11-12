import React from 'react';
import { MapPin, ExternalLink } from 'lucide-react';

interface OpenStreetMapProps {
  latitude?: number;
  longitude?: number;
  name: string;
  address?: string;
  height?: string;
  unlocked?: boolean;
}

/**
 * SNAPSlot Free-Tier OpenStreetMap Component
 * 
 * - Zero cost: uses OpenStreetMap's community tile servers.
 * - Zero API keys required (no Google Maps JavaScript API charges).
 * - Complies with OpenStreetMap attribution guidelines (© OpenStreetMap contributors).
 * - Offers deep link to Google Maps driving directions when unlocked.
 */
export const OpenStreetMap: React.FC<OpenStreetMapProps> = ({
  latitude = 26.8467,
  longitude = 80.9462,
  name,
  address,
  height = '240px',
  unlocked = false
}) => {
  // Bounding box: ~1km radius around coordinates
  const delta = 0.008;
  const bbox = `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${latitude},${longitude}`;
  const osmFullUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
  const gmapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
          <h3 className="text-sm font-bold text-slate-900">Location & Neighborhood</h3>
        </div>
        {unlocked && (
          <a
            href={gmapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 hover:bg-blue-100 transition-colors"
          >
            <span>Live Directions</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* Embedded OpenStreetMap */}
      <div className="relative w-full overflow-hidden bg-slate-100" style={{ height }}>
        <iframe
          title={`Map of ${name}`}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          src={embedUrl}
          className="w-full h-full filter saturate-105"
        />
      </div>

      {/* Mandatory OSM Attribution Footer */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600 font-medium">
        <div className="truncate max-w-[70%] text-slate-700">
          {address || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`}
        </div>
        <div>
          <a
            href={osmFullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-600 hover:text-slate-900 underline"
          >
            © OpenStreetMap contributors
          </a>
        </div>
      </div>
    </div>
  );
};
