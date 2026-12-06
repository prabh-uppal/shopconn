import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Bell, Heart, MessageCircle, ShoppingBag, Trash2, CheckCheck, CircleAlert, UserPlus } from 'lucide-react';
import { getNotifications, markAllNotificationsRead, markNotificationRead, deleteNotification, Notification } from '../lib/store';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [activeTab, setActiveTab] = useState<'interactions' | 'orders'>('interactions');

  const reload = () => {
    if (!user || user.isLocalGuest) { setNotifications([]); setLoading(false); return; }
    const all = getNotifications().filter(n => n.userId === user.uid);
    setNotifications(all);
    setLoading(false);
    // auto-mark unread as read
    all.filter(n => !n.read).forEach(n => markNotificationRead(n.id));
  };

  useEffect(() => { reload(); }, [user]);

  const interactionNotifications = notifications.filter(n => n.type !== 'order');
  const orderNotifications = notifications.filter(n => n.type === 'order');
  const currentList = activeTab === 'interactions' ? interactionNotifications : orderNotifications;

  const handleMarkAllRead = () => {
    if (!user) return;
    markAllNotificationsRead(user.uid);
    reload();
  };

  const handleConfirmClearAll = () => {
    setShowConfirmClear(false);
    currentList.forEach(n => deleteNotification(n.id));
    reload();
  };

  const handleNotifClick = (notif: Notification) => {
    markNotificationRead(notif.id);
    if (notif.type === 'order') navigate('/orders');
    reload();
  };

  const handleDeleteNotif = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteNotification(id);
    reload();
  };

  const formatTimeAgo = (iso?: string) => {
    if (!iso) return 'Just now';
    const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'like': return <Heart className="w-5 h-5 text-red-500 fill-current" />;
      case 'comment': return <MessageCircle className="w-5 h-5 text-blue-400 fill-current" />;
      case 'order': return <ShoppingBag className="w-5 h-5 text-emerald-400" />;
      case 'follow': return <UserPlus className="w-5 h-5 text-purple-400" />;
      default: return <Bell className="w-5 h-5 text-purple-400" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full min-h-screen bg-zinc-950 pb-20">
      <header className="sticky top-0 z-50 bg-zinc-950/80 backdrop-blur-md px-4 py-4 border-b border-zinc-900/50 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-all cursor-pointer"><ArrowLeft className="w-5 h-5" /></button>
          <div className="flex flex-col">
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              Notifications
              {notifications.some(n => !n.read) && <span className="bg-red-500 text-white text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full font-black animate-pulse">NEW</span>}
            </h1>
            <p className="text-xs text-zinc-500">{notifications.length} notifications total</p>
          </div>
        </div>
        {currentList.length > 0 && (
          <div className="flex items-center gap-2">
            {currentList.some(n => !n.read) && <button onClick={handleMarkAllRead} className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-all cursor-pointer"><CheckCheck className="w-4 h-4" /></button>}
            <button onClick={() => setShowConfirmClear(true)} className="p-2 rounded-xl bg-zinc-900 hover:bg-red-950/20 text-zinc-400 hover:text-red-400 transition-all cursor-pointer"><Trash2 className="w-4 h-4" /></button>
          </div>
        )}
      </header>

      {user && (
        <div className="flex border-b border-zinc-900 bg-zinc-950 sticky top-16 z-40 mb-4 px-1">
          {(['interactions', 'orders'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-3 text-center text-sm font-bold border-b-2 transition-all cursor-pointer ${activeTab === tab ? 'border-purple-500 text-white bg-purple-500/5' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}>
              <span className="inline-flex items-center gap-2">
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {(tab === 'interactions' ? interactionNotifications : orderNotifications).filter(n => !n.read).length > 0 && (
                  <span className={`text-white text-[10px] px-2 py-0.5 rounded-full font-black ${tab === 'interactions' ? 'bg-purple-600' : 'bg-emerald-600'}`}>
                    {(tab === 'interactions' ? interactionNotifications : orderNotifications).filter(n => !n.read).length}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="p-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !user ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 py-12 text-center">
            <CircleAlert className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-md font-bold text-white mb-2">Sign-In Required</h3>
            <button onClick={() => navigate('/profile')} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-sm transition-all cursor-pointer">Go to Account Sign In</button>
          </div>
        ) : currentList.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 py-16 text-center">
            <Bell className="w-12 h-12 text-zinc-700 mx-auto mb-4 stroke-[1.5]" />
            <h3 className="text-md font-bold text-white mb-1">All clear!</h3>
            <p className="text-sm text-zinc-500 max-w-xs mx-auto">{activeTab === 'interactions' ? 'No likes, comments, or follow alerts.' : 'No order notifications yet.'}</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {currentList.map(notif => (
                <motion.div key={notif.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} onClick={() => handleNotifClick(notif)}
                  className={`group flex items-start gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${notif.read ? 'bg-zinc-900/40 border-zinc-900/50 hover:bg-zinc-900' : 'bg-gradient-to-r from-zinc-900 to-purple-950/10 border-purple-500/20 hover:border-purple-500/40'}`}>
                  <div className="relative flex-shrink-0">
                    {notif.senderPhoto ? <img src={notif.senderPhoto} alt="" className="w-10 h-10 rounded-xl object-cover border border-zinc-800" /> : <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-750">{getIcon(notif.type)}</div>}
                    <div className="absolute -bottom-1.5 -right-1.5 bg-zinc-950 p-1 rounded-full border border-zinc-900"><div className="p-0.5 rounded-full scale-75">{getIcon(notif.type)}</div></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${notif.read ? 'text-zinc-300' : 'text-zinc-100 font-semibold'}`}>{notif.message}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{formatTimeAgo(notif.createdAt)}</span>
                      {!notif.read && <><span className="w-1 h-1 bg-zinc-700 rounded-full" /><span className="text-[10px] font-black tracking-widest text-purple-400 uppercase">UNREAD</span></>}
                    </div>
                  </div>
                  <div className="flex-shrink-0 self-center flex items-center gap-3">
                    {!notif.read && <span className="block w-2.5 h-2.5 bg-purple-500 rounded-full shadow-lg shadow-purple-500/30" />}
                    <button onClick={e => handleDeleteNotif(e, notif.id)} className="p-2 rounded-xl text-zinc-500 hover:text-red-400 transition-all"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showConfirmClear && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-zinc-900 w-full max-w-sm rounded-3xl border border-zinc-800 p-6 text-center shadow-2xl">
              <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6" /></div>
              <h3 className="text-lg font-bold text-white mb-2">Delete all {activeTab} notifications?</h3>
              <p className="text-sm text-zinc-400 mb-6">This cannot be undone.</p>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowConfirmClear(false)} className="flex-1 py-3 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-bold text-sm transition-all cursor-pointer">Cancel</button>
                <button onClick={handleConfirmClearAll} className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm transition-all cursor-pointer">Delete</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationsPage;
