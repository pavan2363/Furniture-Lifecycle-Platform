import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapPin } from 'lucide-react';

// Fix Leaflet default marker icon path in Vite
const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function LocationDisplayMap({
  lat = 12.9716,
  lng = 77.5946,
  address = 'Pickup Location',
  height = '280px',
  zoom = 14,
}) {
  const latitude = Number(lat);
  const longitude = Number(lng);

  return (
    <div className="w-full space-y-2">
      <div
        className="relative w-full rounded-2xl overflow-hidden border border-stone-800 shadow-lg"
        style={{ height }}
      >
        <MapContainer
          center={[latitude, longitude]}
          zoom={zoom}
          scrollWheelZoom={false}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[latitude, longitude]}>
            <Popup>
              <div className="text-xs font-sans text-stone-900 font-semibold">
                {address}
              </div>
            </Popup>
          </Marker>
        </MapContainer>
      </div>

      <div className="flex items-center justify-between text-[11px] text-stone-400 font-mono px-1">
        <div className="flex items-center gap-1.5 text-stone-300">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span className="truncate">{address}</span>
        </div>
        <div>
          [{latitude.toFixed(4)}, {longitude.toFixed(4)}]
        </div>
      </div>
    </div>
  );
}
