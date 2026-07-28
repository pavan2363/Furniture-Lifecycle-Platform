import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { recyclingService } from '../../services/recyclingService';
import { Recycle, ShieldAlert, ShieldCheck, MapPin, Truck, CheckCircle2, LogIn, UserPlus } from 'lucide-react';

export default function RecyclerHub() {
  const { user, partner, token, isAuthenticated } = useAuth();
  const [batches, setBatches] = useState([]);
  const [materialFilter, setMaterialFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isPending = partner?.verificationStatus === 'PENDING';
  const isAuthorizedRole = user?.role === 'RECYCLER' || user?.role === 'ADMIN';

  const fetchFeed = () => {
    const authToken = token || localStorage.getItem('accessToken');
    if (!authToken || !isAuthorizedRole || isPending) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const filters = materialFilter !== 'All' ? { materialType: materialFilter } : {};

    recyclingService
      .getRecyclingFeed(authToken, filters)
      .then((res) => {
        if (res.success) {
          setBatches(res.data);
        } else {
          setErrorMsg(res.message);
        }
      })
      .catch(() => setErrorMsg('Failed to fetch recycling material feed.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchFeed();
  }, [partner?.verificationStatus, materialFilter, isAuthenticated, token]);

  const handleClaim = async (id) => {
    const authToken = token || localStorage.getItem('accessToken');
    const res = await recyclingService.claimBatch(id, {}, authToken);

    if (res.success) {
      setStatusMsg('Recycling material batch claimed! Transport manifest generated.');
      fetchFeed();
    } else {
      setErrorMsg(res.message);
    }
  };

  const materialPills = [
    { id: 'All', label: 'All Materials' },
    { id: 'wood', label: '🪵 Timber / Wood' },
    { id: 'metal', label: '⚙️ Steel / Metal' },
    { id: 'upholstery', label: '🧵 Foam / Upholstery' },
    { id: 'mixed', label: '📦 Mixed Materials' },
  ];

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Recycler Hub Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-stone-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-wider">
              <Recycle className="w-4 h-4" />
              <span>Industrial Material Recovery Hub</span>
            </div>
            <h1 className="text-3xl font-extrabold text-stone-50 mt-1">
              {partner?.organizationName || 'Recycling Partner Portal'}
            </h1>
            <p className="text-sm text-stone-400 mt-1">
              Procure bulk timber, steel, aluminum, and polyurethane foam feedstock for raw material reprocessing.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isAuthenticated ? (
              <span className="text-xs text-stone-400">Authentication Required</span>
            ) : isPending ? (
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400 px-4 py-2 rounded-full bg-amber-950/40 border border-amber-500/40">
                <ShieldAlert className="w-4 h-4 animate-pulse" />
                <span>Accreditation: PENDING ADMIN REVIEW</span>
              </div>
            ) : isAuthorizedRole ? (
              <div className="flex items-center gap-2 text-xs font-extrabold text-blue-400 px-4 py-2 rounded-full bg-blue-950/40 border border-blue-500/40">
                <ShieldCheck className="w-4 h-4" />
                <span>Certified Industrial Recycler</span>
              </div>
            ) : (
              <div className="text-xs text-stone-400">Customer Role Account</div>
            )}
          </div>
        </div>

        {/* Auth Required State */}
        {!isAuthenticated && (
          <div className="glass-panel p-8 rounded-3xl border border-stone-800 text-center max-w-xl mx-auto space-y-4 py-12">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Recycle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-stone-50">Recycler Partner Log In Required</h2>
            <p className="text-xs text-stone-400 leading-relaxed">
              Accessing industrial raw material feeds (wood, steel, foam) and transport manifests requires a verified Recycler partner account.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-stone-950 font-bold text-xs flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                <span>Log In as Recycler</span>
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-200 border border-stone-800 font-bold text-xs flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>Register Recycler Account</span>
              </Link>
            </div>
          </div>
        )}

        {/* Customer Role Notice */}
        {isAuthenticated && !isAuthorizedRole && (
          <div className="glass-panel p-6 rounded-2xl border border-stone-800 bg-stone-900/50 space-y-3 max-w-2xl mx-auto text-center">
            <h3 className="text-lg font-bold text-stone-100">Industrial Recycler Account Required</h3>
            <p className="text-xs text-stone-400">
              You are currently logged in as a <strong>{user?.role}</strong>. Material feedstock feeds and industrial transport manifests are restricted to accredited Recycler partners.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500 text-stone-950 font-bold text-xs mt-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Recycler Partner Account</span>
            </Link>
          </div>
        )}

        {/* Accreditation Warning Banner for PENDING Recyclers */}
        {isAuthenticated && isAuthorizedRole && isPending && (
          <div className="glass-panel p-6 rounded-2xl border border-amber-500/30 bg-amber-950/20 space-y-3">
            <div className="flex items-center gap-3 text-amber-400 font-bold text-base">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <span>Recycler Accreditation Review Pending</span>
            </div>
            <p className="text-sm text-stone-300 leading-relaxed">
              Your facility registration number (<strong>{partner?.registrationNumber}</strong>) is currently undergoing Admin review. Access to raw material feedstock feeds requires verified recycling facility accreditation.
            </p>
          </div>
        )}

        {statusMsg && (
          <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-400 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Material Feed (Visible ONLY when VERIFIED) */}
        {isAuthenticated && isAuthorizedRole && !isPending && (
          <div className="space-y-6">
            {/* Material Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-stone-400 mr-2">Filter Material Feed:</span>
              {materialPills.map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setMaterialFilter(pill.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    materialFilter === pill.id
                      ? 'bg-blue-500 text-stone-950 shadow-md shadow-blue-500/20'
                      : 'bg-stone-900/80 text-stone-400 hover:bg-stone-900 border border-stone-800'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="text-center py-12 text-stone-400 animate-pulse">Loading material feed...</div>
            ) : batches.length === 0 ? (
              <div className="text-center py-16 glass-panel rounded-2xl border border-stone-800 text-stone-400">
                No active RECYCLE batches found for material filter '{materialFilter}'.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {batches.map((item) => (
                  <div
                    key={item._id}
                    className="glass-panel p-5 rounded-2xl border border-stone-800/80 hover:border-blue-500/40 transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="h-48 rounded-xl overflow-hidden bg-stone-900 relative">
                        <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-black bg-blue-500 text-stone-950 uppercase">
                          {item.materialType || 'RECYCLE'}
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{item.category}</span>
                        <h3 className="font-bold text-lg text-stone-100 mt-0.5 truncate">{item.title}</h3>
                        <p className="text-xs text-stone-400 line-clamp-2 mt-1">{item.description}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-stone-900/90 border border-stone-800/80 text-xs space-y-1">
                        <div className="flex justify-between text-stone-300">
                          <span>Est. Recoverable Weight:</span>
                          <span className="font-bold text-blue-400">~{item.sustainabilityImpact?.estWeightKg} kg</span>
                        </div>
                        <div className="flex justify-between text-stone-300">
                          <span>CO2 Avoided:</span>
                          <span className="font-bold text-emerald-400">~{item.sustainabilityImpact?.co2SavedEstimate} kg</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-stone-400 pt-1">
                        <MapPin className="w-3.5 h-3.5 text-stone-500" />
                        <span className="truncate">{item.location?.address}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleClaim(item._id)}
                      className="w-full py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-stone-950 font-extrabold text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Truck className="w-4 h-4" />
                      <span>Claim Batch & Schedule Pickup</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
