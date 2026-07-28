import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { furnitureService } from '../services/furnitureService';
import { MapPin, ArrowLeft, Trees } from 'lucide-react';
import LocationDisplayMap from '../components/LocationDisplayMap';

export default function FurnitureDetails() {
  const { id } = useParams();
  const [furniture, setFurniture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    furnitureService
      .getById(id)
      .then((res) => {
        if (res.success) {
          setFurniture(res.data);
        } else {
          setError(res.message);
        }
      })
      .catch(() => setError('Failed to fetch listing details.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center">Loading listing details...</div>;
  }

  if (error || !furniture) {
    return (
      <div className="min-h-screen bg-stone-950 text-stone-100 p-12 text-center">
        <p className="text-rose-400">{error || 'Listing not found.'}</p>
        <Link to="/browse" className="mt-4 inline-block text-xs font-bold text-emerald-400 hover:underline">
          &larr; Back to Browse
        </Link>
      </div>
    );
  }

  // GeoJSON coordinates array: [lng, lat]
  const coordinates = furniture.location?.coordinates || [77.5946, 12.9716];
  const lng = coordinates[0];
  const lat = coordinates[1];
  const fullAddress = furniture.location?.address || 'Pickup Location Address';

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <Link to="/browse" className="inline-flex items-center gap-2 text-xs font-bold text-stone-400 hover:text-stone-200">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Browse Listings</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Gallery & Location Map */}
          <div className="space-y-6">
            <div className="h-96 rounded-2xl overflow-hidden bg-stone-900 border border-stone-800 shadow-lg">
              <img src={furniture.images[0]} alt={furniture.title} className="w-full h-full object-cover" />
            </div>

            {/* Read-Only OpenStreetMap Display */}
            <div className="glass-panel p-5 rounded-2xl border border-stone-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <MapPin className="w-4 h-4" />
                <span>Pickup Location (OpenStreetMap)</span>
              </div>
              <LocationDisplayMap
                lat={lat}
                lng={lng}
                address={fullAddress}
                height="260px"
              />
            </div>
          </div>

          {/* Listing Details */}
          <div className="space-y-6">
            <div>
              <span className="text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {furniture.actionType} CHANNEL
              </span>
              <h1 className="text-3xl font-extrabold text-stone-50 mt-3">{furniture.title}</h1>
              <p className="text-sm text-stone-400 mt-1">{furniture.category} • Condition: {furniture.condition}</p>
            </div>

            {furniture.actionType === 'SELL' && (
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30">
                <span className="text-xs text-amber-400 font-semibold block">Listing Price</span>
                <span className="text-3xl font-black text-amber-400">₹{furniture.price?.toLocaleString()}</span>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-stone-300 uppercase tracking-wider">Description</h4>
              <p className="text-sm text-stone-300 leading-relaxed glass-panel p-4 rounded-xl border border-stone-800">
                {furniture.description}
              </p>
            </div>

            {/* Sustainability Impact Card */}
            <div className="glass-panel p-5 rounded-xl border border-emerald-500/20 bg-emerald-950/10 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <Trees className="w-5 h-5" />
                <span>Sustainability Impact Metrics</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-3 rounded-lg bg-stone-900/80 border border-stone-800">
                  <span className="block text-xl font-extrabold text-stone-100">~{furniture.sustainabilityImpact?.estWeightKg} kg</span>
                  <span className="text-xs text-stone-400">Landfill Waste Diverted</span>
                </div>
                <div className="p-3 rounded-lg bg-stone-900/80 border border-stone-800">
                  <span className="block text-xl font-extrabold text-emerald-400">~{furniture.sustainabilityImpact?.co2SavedEstimate} kg</span>
                  <span className="text-xs text-stone-400">CO2 Emissions Saved</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <button className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-stone-950 font-black shadow-lg shadow-emerald-500/20 transition-all cursor-pointer">
              {furniture.actionType === 'SELL' && 'Purchase with Escrow Protection'}
              {furniture.actionType === 'DONATE' && 'Claim Donation for NGO'}
              {furniture.actionType === 'RECYCLE' && 'Submit Recycling Material Bid'}
              {furniture.actionType === 'DISPOSE' && 'Book Zero-Landfill Eco-Disposal'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
