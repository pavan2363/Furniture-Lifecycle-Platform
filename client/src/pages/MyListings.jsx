import React, { useState, useEffect } from 'react';
import { furnitureService } from '../services/furnitureService';
import { useAuth } from '../context/AuthContext';
import { Trash2, Edit, RefreshCw, ShoppingBag, HeartHandshake, Recycle, Activity } from 'lucide-react';

export default function MyListings() {
  const { token } = useAuth();
  const [listings, setListings] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const fetchListings = () => {
    setLoading(true);
    const authToken = token || localStorage.getItem('accessToken');
    furnitureService
      .getMyListings(authToken)
      .then((res) => {
        if (res.success) {
          setListings(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchListings();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    const authToken = token || localStorage.getItem('accessToken');
    const res = await furnitureService.delete(id, authToken);
    if (res.success) {
      setMsg('Listing deleted successfully.');
      fetchListings();
    }
  };

  const channelBadges = {
    SELL: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    DONATE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    RECYCLE: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    DISPOSE: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  };

  const filtered = activeTab === 'ALL' ? listings : listings.filter((l) => l.status === activeTab);

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-stone-50">My Listings Dashboard</h1>
            <p className="text-sm text-stone-400 mt-1">Manage your active and completed furniture disposition listings</p>
          </div>
          <button
            onClick={fetchListings}
            className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-xs font-semibold flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-2 border-b border-stone-800 pb-3">
          {['ALL', 'AVAILABLE', 'RESERVED', 'COMPLETED'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-emerald-500 text-stone-950 shadow-md'
                  : 'bg-stone-900/60 text-stone-400 hover:bg-stone-900 border border-stone-800'
              }`}
            >
              {tab} ({tab === 'ALL' ? listings.length : listings.filter((l) => l.status === tab).length})
            </button>
          ))}
        </div>

        {msg && <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-sm">{msg}</div>}

        {/* Listings Grid */}
        {loading ? (
          <div className="text-center py-12 text-stone-400 animate-pulse">Loading your listings...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 glass-panel rounded-2xl border border-stone-800 text-stone-400 space-y-3">
            <p className="text-base font-semibold">No listings found under this filter.</p>
            <a href="/listings/create" className="inline-block text-xs font-bold text-emerald-400 hover:underline">
              + List Your First Furniture Item
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <div key={item._id} className="glass-panel p-5 rounded-2xl border border-stone-800/80 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="h-44 rounded-xl overflow-hidden bg-stone-900 relative">
                    <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                    <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-extrabold border ${channelBadges[item.actionType]}`}>
                      {item.actionType}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-lg text-stone-100 truncate">{item.title}</h3>
                    <p className="text-xs text-stone-400 mt-0.5">{item.category} • Condition: {item.condition}</p>
                    {item.actionType === 'SELL' && (
                      <span className="block mt-2 font-extrabold text-amber-400 text-lg">₹{item.price?.toLocaleString()}</span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-800/80 flex items-center justify-between">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-800">
                    {item.status}
                  </span>

                  <button
                    onClick={() => handleDelete(item._id)}
                    className="p-2 rounded-lg bg-stone-900 hover:bg-rose-950/50 hover:text-rose-400 text-stone-400 border border-stone-800 transition-colors"
                    title="Delete Listing"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
