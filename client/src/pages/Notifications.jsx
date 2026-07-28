import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Bell, CheckCircle2, ShieldCheck, Truck, ShoppingBag, HeartHandshake, Recycle, Trash2 } from 'lucide-react';

export default function Notifications() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const authToken = token || localStorage.getItem('accessToken');

  const fetchNotifications = () => {
    fetch('http://localhost:5000/api/v1/notifications', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.success) {
          setNotifications(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    await fetch(`http://localhost:5000/api/v1/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    fetchNotifications();
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-stone-50 flex items-center gap-2">
              <Bell className="w-6 h-6 text-emerald-400" />
              <span>Notification Center</span>
            </h1>
            <p className="text-xs text-stone-400 mt-1">In-app activity alerts and email dispatch logs.</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-stone-400 animate-pulse">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 glass-panel rounded-2xl border border-stone-800 text-stone-400">
            No notifications yet.
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`glass-panel p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                  n.isRead ? 'border-stone-800/60 opacity-80' : 'border-emerald-500/40 bg-emerald-950/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-stone-900 border border-stone-800 text-emerald-400 shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-stone-100">{n.title}</h3>
                    <p className="text-xs text-stone-300 leading-relaxed">{n.message}</p>
                    <span className="text-[10px] text-stone-500 block pt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                {!n.isRead && (
                  <button
                    onClick={() => handleMarkRead(n._id)}
                    className="px-3 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 font-semibold text-xs border border-stone-800 cursor-pointer shrink-0"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
