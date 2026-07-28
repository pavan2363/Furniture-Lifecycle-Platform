import React, { useState, useEffect } from 'react';
import { purchaseService } from '../services/purchaseService';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  ShoppingBag, 
  MapPin, 
  ShieldCheck, 
  CheckCircle2, 
  LocateFixed, 
  Navigation,
  DollarSign,
  Building,
  Filter
} from 'lucide-react';

/**
 * Haversine formula to compute distance in kilometers between two GPS coordinates
 */
function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) return null;
  const R = 6371; // Radius of Earth in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Number(distance.toFixed(1));
}

export default function Browse() {
  const { token } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Multi-Criteria Filters
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('All');
  const [condition, setCondition] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');

  // GPS "Near Me" State
  const [userLocation, setUserLocation] = useState(null); // { lat, lng }
  const [geoLocating, setGeoLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  // Modal / Request State
  const [selectedItem, setSelectedItem] = useState(null);
  const [requestMsg, setRequestMsg] = useState('');
  const [offeredPrice, setOfferedPrice] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const fetchBrowseFeed = () => {
    setLoading(true);
    const filters = {};
    if (search) filters.search = search;
    if (city) filters.city = city;
    if (category !== 'All') filters.category = category;
    if (condition !== 'All') filters.condition = condition;
    if (minPrice) filters.minPrice = minPrice;
    if (maxPrice) filters.maxPrice = maxPrice;
    if (sort) filters.sort = sort;

    purchaseService
      .getBrowseListings(filters)
      .then((res) => {
        if (res.success) {
          let items = res.data;

          // If user location is active, calculate distance in km & sort by nearest distance
          if (userLocation) {
            items = items.map((item) => {
              const coords = item.location?.coordinates || [77.5946, 12.9716]; // [lng, lat]
              const distanceKm = calculateHaversineDistanceKm(
                userLocation.lat,
                userLocation.lng,
                coords[1],
                coords[0]
              );
              return { ...item, distanceKm };
            });

            if (sort === 'near_me') {
              items.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
            }
          }

          setListings(items);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBrowseFeed();
  }, [category, condition, sort, city, userLocation]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBrowseFeed();
  };

  // Trigger Browser Geolocation for "Near Me" feature
  const handleNearMeClick = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setSort('near_me');
        setGeoLocating(false);
      },
      (err) => {
        console.log('GPS Geolocation Error:', err.message);
        // Fallback: Default to Bengaluru coordinates if permission denied
        const fallbackCoords = { lat: 12.9716, lng: 77.5946 };
        setUserLocation(fallbackCoords);
        setSort('near_me');
        setGeoError('Location permission denied. Showing items near Bengaluru.');
        setGeoLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleOpenRequestModal = (item) => {
    setSelectedItem(item);
    setOfferedPrice(item.price || '');
    setRequestMsg(`Hi, I'm interested in purchasing your ${item.title}.`);
    setStatusMsg('');
  };

  const handleSendRequest = async () => {
    if (!selectedItem) return;
    const authToken = token || localStorage.getItem('accessToken');
    if (!authToken) {
      alert('Please sign in to submit a purchase request.');
      return;
    }

    const res = await purchaseService.createRequest(
      {
        furnitureId: selectedItem._id,
        offeredPrice: Number(offeredPrice),
        message: requestMsg,
      },
      authToken
    );

    if (res.success) {
      setStatusMsg('Purchase request submitted with Escrow Hold!');
      setTimeout(() => {
        setSelectedItem(null);
        setStatusMsg('');
        fetchBrowseFeed();
      }, 1500);
    } else {
      setStatusMsg(`Error: ${res.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Marketplace Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-stone-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <ShoppingBag className="w-4 h-4" />
              <span>Secondary Marketplace</span>
            </div>
            <h1 className="text-3xl font-extrabold text-stone-50 mt-1">Browse & Buy Furniture</h1>
            <p className="text-sm text-stone-400 mt-1">
              Strictly pre-loved items for sale with escrow-style buyer protection and nearby search.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleNearMeClick}
              disabled={geoLocating}
              className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-md ${
                userLocation
                  ? 'bg-emerald-500 text-stone-950 shadow-emerald-500/20'
                  : 'bg-stone-900 border border-stone-800 text-stone-200 hover:border-emerald-500/50'
              }`}
            >
              <LocateFixed className={`w-4 h-4 ${geoLocating ? 'animate-spin text-amber-400' : ''}`} />
              <span>{geoLocating ? 'Locating GPS...' : userLocation ? 'Near Me Active (GPS)' : 'Find Near Me'}</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs text-amber-400 font-semibold px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <ShieldCheck className="w-4 h-4" />
              <span>Escrow Hold</span>
            </div>
          </div>
        </div>

        {geoError && (
          <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-400 text-xs flex items-center justify-between">
            <span>{geoError}</span>
            <button onClick={() => setGeoError('')} className="text-xs font-bold hover:underline">Dismiss</button>
          </div>
        )}

        {/* Filter Controls Bar */}
        <div className="glass-panel p-5 rounded-2xl border border-stone-800 space-y-4">
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative w-full sm:col-span-2">
              <input
                type="text"
                placeholder="Search tables, chairs, sofas by keyword..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-sm focus:outline-none focus:border-amber-400"
              />
              <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5" />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Filter City (e.g. Bengaluru)"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-xs focus:outline-none focus:border-amber-400"
                />
                <Building className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-3" />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs transition-all cursor-pointer shrink-0"
              >
                Apply Filters
              </button>
            </div>
          </form>

          {/* Multi-Criteria Filters Row */}
          <div className="flex flex-wrap items-center gap-4 text-xs pt-2 border-t border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="text-stone-400 font-semibold">Category:</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-200 focus:outline-none"
              >
                <option value="All">All Categories</option>
                <option value="Chairs & Seating">Chairs & Seating</option>
                <option value="Tables & Desks">Tables & Desks</option>
                <option value="Sofas & Couches">Sofas & Couches</option>
                <option value="Beds & Mattresses">Beds & Mattresses</option>
                <option value="Storage & Cabinets">Storage & Cabinets</option>
                <option value="Outdoor">Outdoor</option>
                <option value="Decor & Others">Decor & Others</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-stone-400 font-semibold">Condition:</span>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-200 focus:outline-none"
              >
                <option value="All">All Conditions</option>
                <option value="LIKE_NEW">Like New</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
                <option value="DAMAGED_FOR_PARTS">Damaged / For Parts</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-stone-400 font-semibold">Price (₹):</span>
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-20 px-2 py-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-200 text-xs focus:outline-none"
              />
              <span className="text-stone-600">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-20 px-2 py-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-200 text-xs focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-stone-400 font-semibold">Sort By:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-200 focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="near_me">Nearest Proximity (GPS)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="text-center py-16 text-stone-400 animate-pulse">Fetching marketplace listings...</div>
        ) : listings.length === 0 ? (
          <div className="text-center py-16 glass-panel rounded-2xl border border-stone-800 text-stone-400 space-y-2">
            <p className="text-base font-semibold">No SELL listings match your search criteria.</p>
            <p className="text-xs text-stone-500">Try clearing filters or clicking "Find Near Me".</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => {
              const coords = item.location?.coordinates || [77.5946, 12.9716];
              const distKm = userLocation
                ? item.distanceKm ?? calculateHaversineDistanceKm(userLocation.lat, userLocation.lng, coords[1], coords[0])
                : null;

              return (
                <div
                  key={item._id}
                  className="glass-panel p-5 rounded-2xl border border-stone-800/80 hover:border-amber-500/40 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="h-48 rounded-xl overflow-hidden bg-stone-900 relative">
                      <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-black bg-amber-500 text-stone-950 shadow-md">
                        ₹{item.price?.toLocaleString()}
                      </span>

                      {/* Distance Badge in Kilometres */}
                      {distKm !== null && (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-extrabold bg-stone-950/90 text-emerald-400 border border-emerald-500/40 backdrop-blur-md flex items-center gap-1 shadow-lg">
                          <Navigation className="w-3 h-3 text-emerald-400" />
                          <span>{distKm} km away</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{item.category} • {item.condition}</span>
                      <h3 className="font-bold text-lg text-stone-100 mt-0.5 truncate">{item.title}</h3>
                      <p className="text-xs text-stone-400 line-clamp-2 mt-1">{item.description}</p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-stone-400 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                      <span className="truncate">{item.location?.address}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenRequestModal(item)}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs transition-all cursor-pointer"
                  >
                    Request Purchase (Escrow)
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Request Purchase Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-stone-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel max-w-md w-full p-6 rounded-2xl border border-amber-500/30 space-y-5">
            <h3 className="text-xl font-bold text-stone-50">Request Purchase</h3>
            <p className="text-xs text-stone-400">
              Submitting an offer holds your payment in Escrow until you inspect and accept delivery.
            </p>

            {statusMsg && (
              <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{statusMsg}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-300">Target Item</label>
                <span className="block font-bold text-sm text-stone-100 mt-1">{selectedItem.title}</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-400">Offered Price (₹)</label>
                <input
                  type="number"
                  value={offeredPrice}
                  onChange={(e) => setOfferedPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/40 text-stone-100 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300">Message to Seller</label>
                <textarea
                  rows={2}
                  value={requestMsg}
                  onChange={(e) => setRequestMsg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="flex-1 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 font-semibold text-xs border border-stone-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendRequest}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs cursor-pointer"
              >
                Confirm Escrow Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
