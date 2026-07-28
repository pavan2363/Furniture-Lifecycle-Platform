import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShoppingBag, 
  HeartHandshake, 
  Recycle, 
  Trash2, 
  Upload, 
  MapPin, 
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Building,
  Navigation,
  Search
} from 'lucide-react';
import { furnitureService } from '../services/furnitureService';
import { useAuth } from '../context/AuthContext';
import LocationPickerMap from '../components/LocationPickerMap';

export default function ListFurniture() {
  const { token } = useAuth();
  
  const [formData, setFormData] = useState({
    title: '',
    category: 'Tables & Desks',
    description: '',
    condition: 'GOOD',
    ageYears: 2,
    actionType: 'SELL',
    price: '',
    street: '12 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    longitude: 77.5946,
    latitude: 12.9716,
    formattedAddress: '12 MG Road, Bengaluru, Karnataka - 560001',
    imageUrl: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=800&q=80',
  });

  const [geocodingStatus, setGeocodingStatus] = useState(''); // 'searching', 'found', 'not_found'
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const channels = [
    {
      id: 'SELL',
      title: 'Buy & Sell',
      subtitle: 'Secondary Market',
      icon: ShoppingBag,
      color: 'border-amber-500 bg-amber-500/10 text-amber-400',
    },
    {
      id: 'DONATE',
      title: 'NGO Donation',
      subtitle: '80G Tax Receipt',
      icon: HeartHandshake,
      color: 'border-emerald-500 bg-emerald-500/10 text-emerald-400',
    },
    {
      id: 'RECYCLE',
      title: 'Recycling',
      subtitle: 'Material Extraction',
      icon: Recycle,
      color: 'border-blue-500 bg-blue-500/10 text-blue-400',
    },
    {
      id: 'DISPOSE',
      title: 'Eco-Disposal',
      subtitle: 'Zero-Landfill Cert',
      icon: Trash2,
      color: 'border-purple-500 bg-purple-500/10 text-purple-400',
    },
  ];

  // OpenStreetMap Nominatim Forward Geocoding Search
  const geocodeAddress = useCallback(async (street, city, state, pincode) => {
    const queryParts = [street, city, state, pincode].filter(Boolean);
    if (queryParts.length === 0) return;

    const query = queryParts.join(', ');
    setGeocodingStatus('searching');

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
        {
          headers: {
            'Accept-Language': 'en',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          const result = data[0];
          const lat = Number(parseFloat(result.lat).toFixed(6));
          const lng = Number(parseFloat(result.lon).toFixed(6));

          setFormData((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng,
            formattedAddress: result.display_name || query,
          }));
          setGeocodingStatus('found');
          return;
        }
      }
      setGeocodingStatus('not_found');
    } catch (e) {
      console.log('Forward geocoding error:', e.message);
      setGeocodingStatus('not_found');
    }
  }, []);

  // Debounce address input typing for automatic Nominatim geocoding
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.street || formData.city) {
        geocodeAddress(formData.street, formData.city, formData.state, formData.pincode);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [formData.street, formData.city, formData.state, formData.pincode, geocodeAddress]);

  const handleMapLocationChange = ({ lat, lng, formattedAddress }) => {
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
      formattedAddress: formattedAddress || prev.formattedAddress,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    if (formData.actionType === 'SELL' && (!formData.price || Number(formData.price) < 0)) {
      setErrorMsg('Price is required and must be non-negative when listing under SELL channel.');
      setLoading(false);
      return;
    }

    try {
      const fullAddress = formData.formattedAddress || `${formData.street}, ${formData.city}, ${formData.state} - ${formData.pincode}`;
      
      const payload = {
        ...formData,
        price: formData.actionType === 'SELL' ? Number(formData.price) : undefined,
        images: [formData.imageUrl],
        address: fullAddress,
        formattedAddress: fullAddress,
        location: {
          type: 'Point',
          coordinates: [Number(formData.longitude), Number(formData.latitude)], // [lng, lat]
          address: fullAddress,
        },
      };

      const res = await furnitureService.create(payload, token || localStorage.getItem('accessToken'));

      if (res.success) {
        setSuccessMsg(`Listing published successfully under ${formData.actionType} channel!`);
        setFormData({
          title: '',
          category: 'Tables & Desks',
          description: '',
          condition: 'GOOD',
          ageYears: 2,
          actionType: 'SELL',
          price: '',
          street: '12 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          longitude: 77.5946,
          latitude: 12.9716,
          formattedAddress: '12 MG Road, Bengaluru, Karnataka - 560001',
          imageUrl: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=800&q=80',
        });
        setGeocodingStatus('');
      } else {
        setErrorMsg(res.message || 'Failed to create listing.');
      }
    } catch (err) {
      setErrorMsg('Network error. Please check server connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Single Decision Point</span>
          <h1 className="text-3xl font-extrabold text-stone-50 mt-1">List Your Furniture</h1>
          <p className="text-sm text-stone-400 mt-1">
            Choose whether to sell, donate to verified NGOs, send for material recycling, or book eco-disposal.
          </p>
        </div>

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-400 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="glass-panel p-8 rounded-2xl border border-stone-800 space-y-6">
          {/* Disposition Channel Selector */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-stone-200">
              Select Disposition Pathway *
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {channels.map((ch) => {
                const Icon = ch.icon;
                const isSelected = formData.actionType === ch.id;
                return (
                  <button
                    type="button"
                    key={ch.id}
                    onClick={() => setFormData({ ...formData, actionType: ch.id })}
                    className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? ch.color
                        : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:border-stone-700'
                    }`}
                  >
                    <Icon className="w-6 h-6 mb-2" />
                    <div>
                      <span className="block font-bold text-sm">{ch.title}</span>
                      <span className="block text-xs text-stone-400">{ch.subtitle}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Item Title & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-300">Item Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Solid Teak Wood Dining Table"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-300">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="Chairs & Seating">Chairs & Seating</option>
                <option value="Tables & Desks">Tables & Desks</option>
                <option value="Sofas & Couches">Sofas & Couches</option>
                <option value="Beds & Mattresses">Beds & Mattresses</option>
                <option value="Storage & Cabinets">Storage & Cabinets</option>
                <option value="Outdoor">Outdoor</option>
                <option value="Decor & Others">Decor & Others</option>
              </select>
            </div>
          </div>

          {/* Conditional Price Field */}
          {formData.actionType === 'SELL' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-amber-400">Listing Price (₹) *</label>
              <input
                type="number"
                required
                min="0"
                placeholder="e.g. 15000"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-900 border border-amber-500/40 text-stone-100 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          {/* Description & Condition */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-stone-300">Description *</label>
            <textarea
              required
              rows={3}
              placeholder="Describe condition, dimensions, wear and tear..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-stone-300">Physical Condition *</label>
            <select
              value={formData.condition}
              onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="LIKE_NEW">Like New (Mint Condition)</option>
              <option value="GOOD">Good (Minor Scuffs)</option>
              <option value="FAIR">Fair (Visible Wear)</option>
              <option value="DAMAGED_FOR_PARTS">Damaged / For Recycling Parts</option>
            </select>
          </div>

          {/* Detailed Address Fields with Nominatim Auto Geocoding */}
          <div className="space-y-4 pt-2 border-t border-stone-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <Building className="w-4 h-4" />
                <span>Pickup Location Address (Auto-Geocoded)</span>
              </div>

              {geocodingStatus === 'searching' && (
                <span className="text-[11px] text-amber-400 font-semibold flex items-center gap-1 animate-pulse">
                  <Search className="w-3 h-3" />
                  Converting address via Nominatim...
                </span>
              )}
              {geocodingStatus === 'found' && (
                <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Address Geocoded! Marker Moved
                </span>
              )}
              {geocodingStatus === 'not_found' && (
                <span className="text-[11px] text-stone-400">
                  Auto-geocode failed. Click map or drag marker manually below.
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-300">Street Address *</label>
              <input
                type="text"
                required
                placeholder="e.g. Flat 302, Green Avenue, 12 MG Road"
                value={formData.street}
                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 focus:outline-none focus:border-emerald-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">City *</label>
                <input
                  type="text"
                  required
                  placeholder="Bengaluru"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">State *</label>
                <input
                  type="text"
                  required
                  placeholder="Karnataka"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">Pincode *</label>
                <input
                  type="text"
                  required
                  placeholder="560001"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-sm focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* OpenStreetMap Interactive Location Picker with Draggable Marker & Reverse Geocoding */}
          <div className="space-y-2 pt-2 border-t border-stone-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <Navigation className="w-4 h-4" />
                <span>Select Map Location (OpenStreetMap)</span>
              </div>
              <span className="text-[11px] text-stone-400">Drag marker or click map to refine exact location</span>
            </div>

            <LocationPickerMap
              initialLat={formData.latitude}
              initialLng={formData.longitude}
              initialAddress={formData.formattedAddress}
              onChange={handleMapLocationChange}
              height="350px"
            />
          </div>

          {/* Image URL Input */}
          <div className="space-y-1.5 pt-2 border-t border-stone-800">
            <label className="block text-xs font-semibold text-stone-300">Photo URL *</label>
            <div className="relative">
              <input
                type="url"
                required
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 focus:outline-none focus:border-emerald-500 text-xs font-mono"
              />
              <Upload className="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-stone-950 font-extrabold shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Publishing Listing...' : `Publish Listing (${formData.actionType})`}
          </button>
        </form>
      </div>
    </div>
  );
}
