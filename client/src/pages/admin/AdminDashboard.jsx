import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { ShieldCheck, ShieldAlert, Users, Leaf, Trash2, CheckCircle2, AlertTriangle, FileText, BarChart3, Lock, Unlock, Mail, RefreshCw } from 'lucide-react';

export default function AdminDashboard() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('accreditation');

  const [pendingPartners, setPendingPartners] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  // Rejection Modal State
  const [rejectPartnerId, setRejectPartnerId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const authToken = token || localStorage.getItem('accessToken');

  const loadData = () => {
    setLoading(true);
    if (activeTab === 'accreditation') {
      adminService.getPendingPartners(authToken).then((res) => {
        if (res.success) setPendingPartners(res.data);
        setLoading(false);
      });
    } else if (activeTab === 'analytics') {
      adminService.getAnalytics(authToken).then((res) => {
        if (res.success) setAnalytics(res.data);
        setLoading(false);
      });
    } else if (activeTab === 'moderation') {
      adminService.getListings(authToken).then((res) => {
        if (res.success) setListings(res.data);
        setLoading(false);
      });
    } else if (activeTab === 'users') {
      adminService.getUsers(authToken).then((res) => {
        if (res.success) setUsers(res.data);
        setLoading(false);
      });
    } else if (activeTab === 'email_logs') {
      adminService.getEmailLogs(authToken).then((res) => {
        if (res.success) setEmailLogs(res.data);
        setLoading(false);
      });
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleApprovePartner = async (id) => {
    const res = await adminService.reviewPartner(id, 'APPROVE', '80G & Permits Verified', authToken);
    if (res.success) {
      setStatusMsg('Partner accreditation VERIFIED successfully!');
      loadData();
    }
  };

  const handleRejectPartner = async () => {
    if (!rejectPartnerId || !rejectReason) return;
    const res = await adminService.reviewPartner(rejectPartnerId, 'REJECT', rejectReason, authToken);
    if (res.success) {
      setStatusMsg('Partner accreditation REJECTED.');
      setRejectPartnerId(null);
      setRejectReason('');
      loadData();
    }
  };

  const handleToggleUserSuspension = async (id) => {
    const res = await adminService.toggleSuspension(id, authToken);
    if (res.success) {
      setStatusMsg(res.message);
      loadData();
    }
  };

  const handleModerateListing = async (id, action) => {
    const res = await adminService.moderateListing(id, action, authToken);
    if (res.success) {
      setStatusMsg(res.message);
      loadData();
    }
  };

  const handleResendEmail = async (log) => {
    const res = await adminService.resendEmail(log.id, { recipient: log.recipient, subject: log.subject, template: log.template }, authToken);
    if (res.success) {
      setStatusMsg(`Email re-enqueued for ${log.recipient}!`);
      loadData();
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Admin Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-stone-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Platform Governance Control Center</span>
            </div>
            <h1 className="text-3xl font-extrabold text-stone-50 mt-1">Admin Command Center</h1>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 bg-stone-900/90 p-1.5 rounded-xl border border-stone-800 text-xs">
            <button
              onClick={() => setActiveTab('accreditation')}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'accreditation' ? 'bg-amber-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              Accreditation Queue ({pendingPartners.length})
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'analytics' ? 'bg-emerald-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              Impact Analytics
            </button>
            <button
              onClick={() => setActiveTab('moderation')}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'moderation' ? 'bg-blue-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              Moderation
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'users' ? 'bg-purple-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              User Governance
            </button>
            <button
              onClick={() => setActiveTab('email_logs')}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'email_logs' ? 'bg-cyan-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              Email Delivery Logs
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* TAB 1: Accreditation Review Queue */}
        {activeTab === 'accreditation' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-stone-100">Pending Partner Accreditation Queue</h2>

            {loading ? (
              <div className="text-center py-12 text-stone-400 animate-pulse">Loading accreditation queue...</div>
            ) : pendingPartners.length === 0 ? (
              <div className="text-center py-16 glass-panel rounded-2xl border border-stone-800 text-stone-400">
                No pending partner accreditation applications.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pendingPartners.map((partner) => (
                  <div key={partner._id} className="glass-panel p-6 rounded-2xl border border-stone-800 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase">
                          {partner.partnerType}
                        </span>
                        <h3 className="font-bold text-lg text-stone-50 mt-1">{partner.organizationName}</h3>
                        <p className="text-xs text-stone-400">Applicant: {partner.userId?.name} ({partner.userId?.email})</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 text-xs space-y-1 text-stone-300">
                      <div>Registration No: <span className="font-mono text-stone-100">{partner.registrationNumber}</span></div>
                      <div>Tax Exemption: <span className="font-mono text-stone-100">{partner.taxExemptionNo || 'N/A'}</span></div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        onClick={() => handleApprovePartner(partner._id)}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Approve & Verify</span>
                      </button>
                      <button
                        onClick={() => setRejectPartnerId(partner._id)}
                        className="flex-1 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 font-bold text-xs border border-rose-500/30 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Global Impact Analytics */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-8">
            <h2 className="text-xl font-bold text-stone-100">Global Environmental Impact Analytics</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="glass-panel p-6 rounded-2xl border border-emerald-500/30 space-y-2">
                <span className="text-xs font-semibold text-emerald-400 uppercase">Total Platform Users</span>
                <p className="text-3xl font-black text-stone-50">{analytics.totalUsers}</p>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-emerald-500/30 space-y-2">
                <span className="text-xs font-semibold text-emerald-400 uppercase">Verified Partners</span>
                <p className="text-3xl font-black text-stone-50">{analytics.verifiedPartners}</p>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-blue-500/30 space-y-2">
                <span className="text-xs font-semibold text-blue-400 uppercase">Total Active Listings</span>
                <p className="text-3xl font-black text-stone-50">{analytics.totalListings}</p>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-purple-500/30 space-y-2">
                <span className="text-xs font-semibold text-purple-400 uppercase">Channel Breakdown</span>
                <div className="text-xs space-y-1 text-stone-300 pt-1">
                  <div>Sell: <span className="font-bold text-stone-100">{analytics.channelBreakdown?.SELL}</span></div>
                  <div>Donate: <span className="font-bold text-emerald-400">{analytics.channelBreakdown?.DONATE}</span></div>
                  <div>Recycle: <span className="font-bold text-blue-400">{analytics.channelBreakdown?.RECYCLE}</span></div>
                  <div>Dispose: <span className="font-bold text-purple-400">{analytics.channelBreakdown?.DISPOSE}</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Email Delivery Logs */}
        {activeTab === 'email_logs' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-stone-100">Email & Notification Delivery Audit Trail</h2>
            {loading ? (
              <div className="text-center py-12 text-stone-400 animate-pulse">Loading email logs...</div>
            ) : emailLogs.length === 0 ? (
              <div className="text-center py-16 glass-panel rounded-2xl border border-stone-800 text-stone-400">
                No email delivery log records found.
              </div>
            ) : (
              <div className="glass-panel rounded-2xl border border-stone-800 overflow-hidden">
                <table className="w-full text-left text-xs text-stone-300">
                  <thead className="bg-stone-900 border-b border-stone-800 text-stone-400 uppercase font-semibold">
                    <tr>
                      <th className="p-4">Recipient</th>
                      <th className="p-4">Subject</th>
                      <th className="p-4">Template</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800/60">
                    {emailLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-stone-900/40">
                        <td className="p-4 font-mono">{log.recipient}</td>
                        <td className="p-4 font-medium text-stone-100">{log.subject}</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-stone-800 border border-stone-700 text-[10px] font-bold">
                            {log.template}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'SENT' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="p-4 text-stone-400">{new Date(log.sent_at).toLocaleString()}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleResendEmail(log)}
                            className="px-3 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold border border-stone-700 inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> Resend
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
