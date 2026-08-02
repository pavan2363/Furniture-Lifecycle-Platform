import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Browse from './pages/Browse';
import FurnitureDetails from './pages/FurnitureDetails';
import ListFurniture from './pages/ListFurniture';
import MyListings from './pages/MyListings';
import NgoHub from './pages/ngo/NgoHub';
import RecyclerHub from './pages/recycler/RecyclerHub';
import DisposalHub from './pages/disposal/DisposalHub';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';
import AdminDashboard from './pages/admin/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import TermsOfService from './pages/TermsOfService';
import PrivacyPolicy from './pages/PrivacyPolicy';

import { 
  Recycle, 
  HeartHandshake, 
  ShoppingBag, 
  Trash2, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  ShieldCheck, 
  Activity,
  Trees,
  FileText,
  Lock,
  PlusCircle,
  MessageSquare,
  Bell,
  User,
  LogOut,
  LogIn,
  ListFilter,
  ShieldAlert
} from 'lucide-react';

function NavigationHeader() {
  const { user, partner, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <header className="relative z-20 border-b border-stone-800/80 glass-panel sticky top-0 bg-stone-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Trees className="w-6 h-6 text-stone-950 stroke-[2.5]" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-stone-100 via-stone-200 to-emerald-400 bg-clip-text text-transparent">
              Furniture LifeCycle
            </span>
            <span className="hidden sm:inline-block ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
              Full Platform Active
            </span>
          </div>
        </Link>

        {/* Primary Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold text-stone-300">
          <Link
            to="/browse"
            className={`px-3 py-2 rounded-lg transition-all ${
              location.pathname === '/browse' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'hover:text-stone-100'
            }`}
          >
            Buy Marketplace
          </Link>
          <Link
            to="/ngo"
            className={`px-3 py-2 rounded-lg transition-all ${
              location.pathname === '/ngo' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'hover:text-stone-100'
            }`}
          >
            NGO Donations
          </Link>
          <Link
            to="/recycler"
            className={`px-3 py-2 rounded-lg transition-all ${
              location.pathname === '/recycler' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'hover:text-stone-100'
            }`}
          >
            Recycling Hub
          </Link>
          <Link
            to="/disposal"
            className={`px-3 py-2 rounded-lg transition-all ${
              location.pathname === '/disposal' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'hover:text-stone-100'
            }`}
          >
            Eco Disposal
          </Link>
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              className={`px-3 py-2 rounded-lg transition-all ${
                location.pathname === '/admin' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-amber-400 hover:text-amber-300'
              }`}
            >
              Admin Portal
            </Link>
          )}
        </nav>

        {/* User Quick Controls */}
        <div className="flex items-center gap-3">
          <Link
            to="/list"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-stone-950 font-extrabold text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>List Item</span>
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/my-listings"
                className="p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 hover:text-stone-100 hover:border-stone-700 text-xs"
                title="My Listings"
              >
                <ListFilter className="w-4 h-4" />
              </Link>

              <Link
                to="/messages"
                className="p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 hover:text-stone-100 hover:border-stone-700 text-xs"
                title="Messages"
              >
                <MessageSquare className="w-4 h-4" />
              </Link>

              <Link
                to="/notifications"
                className="p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 hover:text-stone-100 hover:border-stone-700 text-xs"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
              </Link>

              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 text-xs cursor-pointer"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 font-semibold text-xs transition-all"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-xs border border-stone-700 transition-all"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function LandingPage() {
  const [apiStatus, setApiStatus] = useState('checking');
  const navigate = useNavigate();

  useEffect(() => {
    fetch('http://localhost:5000/api/health')
      .then((res) => res.json())
      .then((data) => setApiStatus(data.status === 'ok' ? 'online' : 'offline'))
      .catch(() => setApiStatus('offline'));
  }, []);

  const pillars = [
    {
      id: 'sell',
      path: '/browse',
      title: 'Buy & Sell',
      subtitle: 'Secondary Marketplace',
      icon: ShoppingBag,
      color: 'from-amber-500/20 to-orange-500/20 text-amber-400',
      border: 'hover:border-amber-500/50',
      desc: 'Give quality furniture a second home with verified listings and escrow-style buyer protection.',
    },
    {
      id: 'donate',
      path: '/ngo',
      title: 'Verified NGO Donation',
      subtitle: 'Social Impact',
      icon: HeartHandshake,
      color: 'from-emerald-500/20 to-teal-500/20 text-emerald-400',
      border: 'hover:border-emerald-500/50',
      desc: 'Direct match with registered non-profits, featuring tax receipts and doorstep pickup scheduling.',
    },
    {
      id: 'recycle',
      path: '/recycler',
      title: 'Material Recycling',
      subtitle: 'Resource Recovery',
      icon: Recycle,
      color: 'from-blue-500/20 to-cyan-500/20 text-blue-400',
      border: 'hover:border-blue-500/50',
      desc: 'Extract valuable wood, metal, and foam for industrial reuse through verified recycling partners.',
    },
    {
      id: 'disposal',
      path: '/disposal',
      title: 'Responsible Disposal',
      subtitle: 'Zero Landfill Target',
      icon: Trash2,
      color: 'from-purple-500/20 to-pink-500/20 text-purple-400',
      border: 'hover:border-purple-500/50',
      desc: 'Certified eco-friendly breakdown for end-of-life items to guarantee zero landfill dumping.',
    },
  ];

  return (
    <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-12 flex flex-col justify-center">
      <div className="text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
          <Sparkles className="w-4 h-4" />
          <span>Single Decision Point for Furniture Disposition</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight text-stone-50">
          What should you do with your{' '}
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
            pre-loved furniture?
          </span>
        </h1>

        <p className="text-lg text-stone-400 leading-relaxed max-w-2xl mx-auto">
          Beyond standard buying & selling — connect directly with verified NGOs, raw material recyclers, and certified zero-landfill disposal services in one unified platform.
        </p>

        <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={() => navigate('/list')}
            className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-stone-950 font-bold shadow-lg shadow-emerald-500/25 transition-all duration-200 flex items-center gap-2 group cursor-pointer"
          >
            <span>List Item Now</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => navigate('/browse')}
            className="px-6 py-3.5 rounded-xl bg-stone-900/90 hover:bg-stone-800 text-stone-200 font-semibold border border-stone-800 transition-all duration-200 cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      </div>

      {/* Pillars Grid */}
      <section id="pillars" className="mt-20">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-stone-100">4 Intelligent Disposition Channels</h2>
          <p className="text-sm text-stone-400 mt-1">Guaranteed options tailored to item condition, urgency, and environmental impact</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                onClick={() => navigate(pillar.path)}
                className={`glass-panel p-6 rounded-2xl glass-panel-hover flex flex-col justify-between border border-stone-800/80 ${pillar.border} cursor-pointer transition-all hover:scale-[1.02]`}
              >
                <div className="space-y-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${pillar.color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500">{pillar.subtitle}</span>
                    <h3 className="text-xl font-bold text-stone-100 mt-0.5">{pillar.title}</h3>
                  </div>
                  <p className="text-sm text-stone-400 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-800/60 flex items-center justify-between text-xs font-semibold text-stone-400 group">
                  <span className="group-hover:text-emerald-400 transition-colors">Enter Channel</span>
                  <ArrowRight className="w-4 h-4 text-stone-600 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

function PageFooter() {
  return (
    <footer className="relative z-10 border-t border-stone-900 py-8 px-6 text-center text-xs text-stone-400 bg-stone-950/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto space-y-3">
        <p className="font-semibold text-stone-300">Furniture LifeCycle Platform &copy; 2026 — Built for Zero Landfill Furniture Waste</p>
        <p className="text-[11px] text-stone-500 max-w-4xl mx-auto leading-relaxed">
          <strong className="text-stone-400">Legal Disclaimer Notice:</strong> This platform documentation, Terms of Service, and Privacy Policy are provided for operational drafting support and do NOT constitute formal legal advice. "VERIFIED" partner badges reflect administrative document checks (80G tax certs, facility processing permits) and do NOT represent a legal warranty, performance guarantee, or endorsement.
        </p>
        <div className="flex items-center justify-center gap-6 text-amber-400 text-xs font-bold pt-1">
          <Link to="/terms" className="hover:underline flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" />
            <span>Terms of Service</span>
          </Link>
          <span className="text-stone-700">•</span>
          <Link to="/privacy" className="hover:underline flex items-center gap-1">
            <Lock className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-stone-950 text-stone-100 selection:bg-emerald-500 selection:text-stone-950 font-sans">
          {/* Background Accent Gradients */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
            <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl"></div>
            <div className="absolute top-1/2 -right-40 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl"></div>
          </div>

          <NavigationHeader />

          <div className="flex-1 relative z-10 flex flex-col">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/browse" element={<Browse />} />
              <Route path="/furniture/:id" element={<FurnitureDetails />} />
              <Route path="/list" element={<ListFurniture />} />
              <Route path="/my-listings" element={<MyListings />} />
              <Route path="/ngo" element={<NgoHub />} />
              <Route path="/recycler" element={<RecyclerHub />} />
              <Route path="/disposal" element={<DisposalHub />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
            </Routes>
          </div>

          <PageFooter />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
