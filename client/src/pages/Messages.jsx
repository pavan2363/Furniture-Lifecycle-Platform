import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, Send, User, Circle, Image, PhoneCall } from 'lucide-react';

export default function Messages() {
  const { user, token } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const authToken = token || localStorage.getItem('accessToken');

  const fetchConversations = () => {
    fetch('http://localhost:5000/api/v1/conversations', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.success) {
          setConversations(res.data);
          if (res.data.length > 0 && !activeConversation) {
            setActiveConversation(res.data[0]);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const fetchMessages = (convId) => {
    fetch(`http://localhost:5000/api/v1/conversations/${convId}/messages`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.success) {
          setMessages(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation._id);
    }
  }, [activeConversation]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMsg.trim() || !activeConversation) return;

    const bodyText = inputMsg;
    setInputMsg('');

    const res = await fetch('http://localhost:5000/api/v1/conversations/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        conversationId: activeConversation._id,
        body: bodyText,
      }),
    });

    const data = await res.json();
    if (data.success) {
      fetchMessages(activeConversation._id);
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-8 px-6">
      <div className="max-w-7xl mx-auto h-[80vh] grid grid-cols-1 lg:grid-cols-3 glass-panel rounded-2xl border border-stone-800 overflow-hidden">
        {/* Conversations Thread Sidebar */}
        <div className="border-r border-stone-800 flex flex-col">
          <div className="p-4 border-b border-stone-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-stone-50 font-bold text-base">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
              <span>Direct Messages</span>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
              Live Socket Active
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-900">
            {loading ? (
              <div className="p-6 text-center text-stone-500 text-xs animate-pulse">Loading conversation threads...</div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-stone-500 text-xs">No active chat threads yet.</div>
            ) : (
              conversations.map((conv) => {
                const partnerUser = conv.participants?.find((p) => p.userId?._id !== user?._id)?.userId;
                const isSelected = activeConversation?._id === conv._id;

                return (
                  <button
                    key={conv._id}
                    onClick={() => setActiveConversation(conv)}
                    className={`w-full p-4 text-left transition-all flex items-center gap-3 cursor-pointer ${
                      isSelected ? 'bg-emerald-950/30 border-l-4 border-emerald-400' : 'hover:bg-stone-900/50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center font-bold text-stone-300 shrink-0">
                      {partnerUser?.name?.charAt(0) || 'U'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-stone-200 truncate">{partnerUser?.name || 'Platform User'}</span>
                        <span className="text-[10px] text-stone-500 uppercase font-semibold">{conv.furnitureId?.actionType}</span>
                      </div>
                      <p className="text-xs text-stone-400 truncate mt-0.5">{conv.furnitureId?.title || 'Listing item'}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Message Bubble Feed & Composer */}
        <div className="lg:col-span-2 flex flex-col bg-stone-950/60">
          {activeConversation ? (
            <>
              {/* Header */}
              <div className="p-4 border-b border-stone-800 flex items-center justify-between glass-panel">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-stone-800 flex items-center justify-center font-bold text-stone-300">
                    <User className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-stone-100">
                      {activeConversation.furnitureId?.title || 'Direct Chat'}
                    </h3>
                    <p className="text-xs text-emerald-400 font-medium">Real-time Socket Room Active</p>
                  </div>
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 p-6 overflow-y-auto space-y-4">
                {messages.map((msg) => {
                  const isMine = msg.senderId?._id === user?._id || msg.senderId === user?._id;
                  return (
                    <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                          isMine
                            ? 'bg-emerald-500 text-stone-950 font-medium rounded-br-none'
                            : 'bg-stone-900 text-stone-200 border border-stone-800 rounded-bl-none'
                        }`}
                      >
                        <p>{msg.body}</p>
                        <span className={`text-[10px] block mt-1 ${isMine ? 'text-stone-900/70' : 'text-stone-500'}`}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-stone-800 flex items-center gap-3 glass-panel">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 text-sm focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs transition-all cursor-pointer flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-stone-500 text-sm">
              Select a conversation thread to view messages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
