import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  Heart,
  MessageCircle,
  ShoppingBag,
  Trash2,
  CheckCheck,
  CircleAlert,
  UserPlus,
} from 'lucide-react';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  deleteNotification,
  Notification,
} from '../lib/store';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [activeTab, setActiveTab] = useState<'interactions' | 'orders'>('interactions');

  const reload = () => {
    if (!user || user.isLocalGuest) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    const all = getNotifications().filter((n) => n.userId === user.uid);
    setNotifications(all);
    setLoading(false);
    all.filter((n) => !n.read).forEach((n) => markNotificationRead(n.id));
  };

  useEffect(() => {
    reload();
  }, [user]);

  const interactionNotifications = notifications.filter((n) => n.type !== 'order');
  const orderNotifications = notifications.filter((n) => n.type === 'order');
  const currentList = activeTab === 'interactions' ? interactionNotifications : orderNotifications;

  const handleMarkAllRead = () => {
    if (!user) return;
    markAllNotificationsRead(user.uid);
    reload();
  };

  const handleConfirmClearAll = () => {
    setShowConfirmClear(false);
    currentList.forEach((n) => deleteNotification(n.id));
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
      case 'like':
        return <Heart className="w-5 h-5 text-accent fill-accent" />;
      case 'comment':
        return <MessageCircle className="w-5 h-5 text-ink-secondary" />;
      case 'order':
        return <ShoppingBag className="w-5 h-5 text-success-text" />;
      case 'follow':
        return <UserPlus className="w-5 h-5 text-accent-text" />;
      default:
        return <Bell className="w-5 h-5 text-accent-text" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full min-h-dvh bg-canvas pb-20">
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md px-4 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] border-b border-line-subtle flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            aria-label="Back to home"
            className="p-2 -ml-1 rounded-full bg-subtle hover:bg-muted text-ink-secondary hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <h1 className="text-lg font-extrabold tracking-tight text-ink flex items-center gap-2">
              Notifications
              {notifications.some((n) => !n.read) && (
                <span className="bg-accent text-accent-fg text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold">
                  New
                </span>
              )}
            </h1>
            <p className="text-xs text-ink-muted tabular-nums">{notifications.length} total</p>
          </div>
        </div>
        {currentList.length > 0 && (
          <div className="flex items-center gap-1.5">
            {currentList.some((n) => !n.read) && (
              <button
                onClick={handleMarkAllRead}
                aria-label="Mark all read"
                className="p-2 rounded-full bg-subtle hover:bg-muted text-ink-secondary hover:text-ink transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setShowConfirmClear(true)}
              aria-label="Clear all notifications"
              className="p-2 rounded-full bg-subtle hover:bg-danger-soft text-ink-secondary hover:text-danger-text transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {user && (
        <div className="flex border-b border-line-subtle bg-surface sticky top-[68px] z-40 px-2">
          {(['interactions', 'orders'] as const).map((tab) => {
            const unreadCount = (
              tab === 'interactions' ? interactionNotifications : orderNotifications
            ).filter((n) => !n.read).length;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-3 text-center text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === tab
                    ? 'border-accent text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink-secondary'
                }`}
              >
                <span className="inline-flex items-center gap-2 capitalize">
                  {tab}
                  {unreadCount > 0 && (
                    <span
                      className={`text-accent-fg text-[10px] px-2 py-0.5 rounded-full font-bold tabular-nums ${
                        tab === 'interactions' ? 'bg-accent' : 'bg-success'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="p-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !user ? (
          <div className="bg-surface border border-line-subtle shadow-card rounded-3xl p-8 py-12 text-center">
            <CircleAlert className="w-10 h-10 text-ink-muted mx-auto mb-3" />
            <h3 className="text-base font-bold text-ink mb-2">Sign in required</h3>
            <button
              onClick={() => navigate('/profile')}
              className="px-6 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full font-semibold text-sm transition-colors cursor-pointer"
            >
              Go to account
            </button>
          </div>
        ) : currentList.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-surface border border-line-subtle shadow-card rounded-3xl p-8 py-16 text-center"
          >
            <Bell className="w-10 h-10 text-ink-muted mx-auto mb-3 stroke-[1.6]" />
            <h3 className="text-base font-bold text-ink mb-1">All caught up</h3>
            <p className="text-xs text-ink-muted max-w-xs mx-auto">
              {activeTab === 'interactions'
                ? 'No likes, comments, or follow alerts right now.'
                : 'No order updates yet.'}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {currentList.map((notif) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  onClick={() => handleNotifClick(notif)}
                  className={`group flex items-start gap-3.5 p-4 rounded-2xl border transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer shadow-card ${
                    notif.read
                      ? 'bg-surface border-line-subtle hover:border-line'
                      : 'bg-accent-soft/50 border-accent-border hover:border-accent'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    {notif.senderPhoto ? (
                      <img
                        src={notif.senderPhoto}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover border border-line-subtle"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-subtle rounded-full flex items-center justify-center border border-line-subtle">
                        {getIcon(notif.type)}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 bg-surface p-0.5 rounded-full border border-line-subtle scale-75">
                      {getIcon(notif.type)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm leading-snug ${
                        notif.read ? 'text-ink-secondary' : 'text-ink font-semibold'
                      }`}
                    >
                      {notif.message}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[11px] font-medium text-ink-muted">
                        {formatTimeAgo(notif.createdAt)}
                      </span>
                      {!notif.read && (
                        <>
                          <span className="w-1 h-1 bg-line-strong rounded-full" />
                          <span className="text-[11px] font-bold text-accent-text">Unread</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0 self-center flex items-center gap-2">
                    {!notif.read && <span className="block w-2 h-2 bg-accent rounded-full" />}
                    <button
                      onClick={(e) => handleDeleteNotif(e, notif.id)}
                      aria-label="Delete notification"
                      className="p-2 rounded-full text-ink-muted hover:text-danger-text hover:bg-danger-soft transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showConfirmClear && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Confirm delete notifications"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-elevated w-full max-w-sm rounded-3xl border border-line p-6 text-center shadow-modal"
            >
              <div className="w-12 h-12 bg-danger-soft text-danger-text rounded-full flex items-center justify-center mx-auto mb-4 border border-danger-border">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-ink mb-1.5">
                Delete all {activeTab} alerts?
              </h3>
              <p className="text-xs text-ink-muted mb-6">This cannot be undone.</p>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowConfirmClear(false)}
                  className="flex-1 py-2.5 px-4 bg-subtle hover:bg-muted text-ink rounded-full font-semibold text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmClearAll}
                  className="flex-1 py-2.5 px-4 bg-danger hover:bg-danger-hover text-accent-fg rounded-full font-semibold text-sm transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationsPage;
