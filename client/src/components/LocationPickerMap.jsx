import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapPin, Navigation, Move } from 'lucide-react';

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

// Helper component to re-center map when parent updates lat/lng (e.g., from Nominatim search)
function MapRecenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng], 15, { animate: true });
    }
  }, [lat, lng, map]);
  return null;
}

// Helper component to handle user map clicks
function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      onLocationSelect(lat, lng);
    },
  });
  return null;
}

export default function LocationPickerMap({
  initialLat = 12.9716, // Default: Bengaluru
  initialLng = 77.5946,
  initialAddress = '',
  onChange,
  height = '360px',
}) {
  const [position, setPosition] = useState({ lat: Number(initialLat), lng: Number(initialLng) });
  const [formattedAddress, setFormattedAddress] = useState(initialAddress);
  const [geocoding, setGeocoding] = useState(false);
  const markerRef = useRef(null);

  // Sync position when parent props change (e.g. forward geocoding search)
  useEffect(() => {
    if (initialLat && initialLng) {
      const newLat = Number(initialLat);
      const newLng = Number(initialLng);
      setPosition({ lat: newLat, lng: newLng });
      if (initialAddress) setFormattedAddress(initialAddress);
    }
  }, [initialLat, initialLng, initialAddress]);

  // Reverse geocoding via OpenStreetMap Nominatim API
  const reverseGeocode = async (lat, lng) => {
    setGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en',
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        const address = data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        setFormattedAddress(address);
        return address;
      }
    } catch (e) {
      console.log('Reverse geocoding warning:', e.message);
    } finally {
      setGeocoding(false);
    }
    const fallbackAddr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    setFormattedAddress(fallbackAddr);
    return fallbackAddr;
  };

  const updateLocation = async (lat, lng) => {
    const formattedLat = Number(lat.toFixed(6));
    const formattedLng = Number(lng.toFixed(6));
    setPosition({ lat: formattedLat, lng: formattedLng });

    const address = await reverseGeocode(formattedLat, formattedLng);

    if (onChange) {
      onChange({
        lat: formattedLat,
        lng: formattedLng,
        formattedAddress: address,
      });
    }
  };

  // Drag handler for Leaflet Marker
  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          updateLocation(latLng.lat, latLng.lng);
        }
      },
    }),
    []
  );

  return (
    <div className="w-full space-y-3">
      <div
        className="relative w-full rounded-2xl overflow-hidden border border-stone-800 shadow-xl"
        style={{ height }}
      >
        <MapContainer
          center={[position.lat, position.lng]}
          zoom={14}
          scrollWheelZoom={true}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapRecenter lat={position.lat} lng={position.lng} />
          <MapClickHandler onLocationSelect={updateLocation} />
          <Marker
            draggable={true}
            eventHandlers={eventHandlers}
            position={[position.lat, position.lng]}
            ref={markerRef}
          />
        </MapContainer>

        <div className="absolute top-3 right-3 z-[1000] px-3 py-1.5 rounded-xl bg-stone-950/90 backdrop-blur-md border border-stone-800 text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 shadow-lg">
          <Move className="w-3.5 h-3.5" />
          <span>Click Map or Drag Marker to Adjust</span>
        </div>
      </div>

      {/* Selected Coordinates & Formatted Address Display */}
      <div className="p-4 rounded-xl bg-stone-900/90 border border-stone-800 text-xs space-y-2 text-stone-300">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
          <div className="flex items-center gap-2 font-bold text-stone-100">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span>Map Marker Location:</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-stone-200">
            <span>Lat: <strong className="text-emerald-400">{position.lat}</strong></span>
            <span>Lng: <strong className="text-emerald-400">{position.lng}</strong></span>
          </div>
        </div>

        <div className="text-xs text-stone-400 flex items-start gap-2 pt-0.5">
          <span className="font-semibold text-stone-300 shrink-0">Formatted Address:</span>
          <span className="text-stone-200 font-sans italic">
            {geocoding ? 'Reverse geocoding location...' : formattedAddress || `${position.lat}, ${position.lng}`}
          </span>
        </div>
      </div>
    </div>
  );
}
