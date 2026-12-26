import React, { useState, useEffect, useRef } from 'react';
import { getProfile, upsertProfile, getProducts, getNotifications, getFollows, getReviews, getWishlist, setWishlist, saveNotifications, saveFollows, saveReviews, saveProducts, getProfiles } from '../lib/store';
import { useAuth } from '../lib/AuthContext';
import {
  useLogoutAllMutation,
  useRevokeSessionMutation,
  useSessionsQuery,
} from '../api/hooks';
import AdminLogistics from './AdminLogistics';
import { 
  X,
  ChevronRight,
  ChevronLeft,
  User,
  MapPin, 
  CreditCard,
  Bell, 
  Globe, 
  Shield, 
  Store, 
  HelpCircle, 
  FileText, 
  LogOut,
  Search,
  Plus,
  Trash2,
  Check,
  Sparkles,
  Send,
  Building,
  Key,
  Database,
  Moon,
  Sun,
  Info,
  Laptop,
  MessageSquare,
  AlertCircle,
  Clock,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import { applyTheme, getSavedTheme } from '../lib/theme';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Address {
  id: string;
  fullName: string;
  street: string;
  city: string;
  zipCode: string;
  phone: string;
  isDefault: boolean;
}

interface CardDetails {
  id: string;
  cardholder: string;
  cardNumber: string;
  expiry: string;
  cardType: 'visa' | 'mastercard' | 'amex';
  isDefault: boolean;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const sessionsQuery = useSessionsQuery();
  const revokeSessionMutation = useRevokeSessionMutation();
  const logoutAllMutation = useLogoutAllMutation();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentSubPage, setCurrentSubPage] = useState<string | null>(null);
  
  const menuScrollTopRef = useRef<number>(0);
  
  // Real-time editable Firestore database state
  const [profileName, setProfileName] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileRole, setProfileRole] = useState('buyer');
  const [savingProfile, setSavingProfile] = useState(false);

  // Addresses stored in localStorage
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [newAddrName, setNewAddrName] = useState('');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrZip, setNewAddrZip] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');

  // Cards stored in localStorage
  const [cards, setCards] = useState<CardDetails[]>([]);
  const [newCardholder, setNewCardholder] = useState('');
  const [newCardNumber, setNewCardNumber] = useState('');
  const [newCardExpiry, setNewCardExpiry] = useState('');
  const [newCardType, setNewCardType] = useState<'visa' | 'mastercard' | 'amex'>('visa');

  // Business / Seller state
  const [shopName, setShopName] = useState('');
  const [shopUsername, setShopUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [shopCategory, setShopCategory] = useState('Crafts');
  const [payoutBank, setPayoutBank] = useState('');
  const [vacationMode, setVacationMode] = useState(false);
  const [savingBusiness, setSavingBusiness] = useState(false);

  // Preference switches (toggles)
  const [pushOrders, setPushOrders] = useState(true);
  const [pushFollowers, setPushFollowers] = useState(true);
  const [pushPromos, setPushPromos] = useState(false);
  const [emailSecurity, setEmailSecurity] = useState(true);
  const [emailDigest, setEmailDigest] = useState(false);

  // App Language and Currency
  const [appLanguage, setAppLanguage] = useState('English (US)');
  const [appCurrency, setAppCurrency] = useState('INR (₹)');
  const [appTheme, setAppTheme] = useState<'light' | 'dark'>(() => getSavedTheme());

  // FAQ Expand state
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);

  // Support inquiry ticket
  const [inquirySubject, setInquirySubject] = useState('Order Issue');
  const [inquiryText, setInquiryText] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');

  // Account Deletion States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteFormConfirmText, setDeleteFormConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowLogoutConfirm(false);
    }
  }, [isOpen]);

  // Load Firestore and LocalStorage variables
  useEffect(() => {
    if (!user || user.isLocalGuest || !isOpen) return;

    const profile = getProfile(user.uid);
    if (profile) {
      setProfileName(profile.displayName || '');
      setProfileBio(profile.bio || '');
      setProfilePhone(profile.phone || '');
      let role = profile.role || 'buyer';
      if (role !== 'seller') {
        const hasProducts = getProducts().some(p => p.sellerId === user.uid);
        if (hasProducts) { role = 'seller'; upsertProfile({ ...profile, role: 'seller' }); }
      }
      setProfileRole(role);
      setShopName(profile.displayName || '');
      setShopUsername(profile.username || '');
      setShopCategory(profile.shopCategory || 'Handmade Crafts');
      setPayoutBank(profile.payoutBank || '');
      setVacationMode(profile.vacationMode || false);
    } else {
      setProfileName(user.displayName || '');
      setProfileRole('buyer');
    }

    // Fetch Shipping Addresses
    const cachedAddr = localStorage.getItem(`shopconn_addr_${user.uid}`);
    if (cachedAddr) {
      setAddresses(JSON.parse(cachedAddr));
    } else {
      const defaults = [
        { id: 'addr_1', fullName: user.displayName || 'John Doe', street: '1600 Amphitheatre Pkwy', city: 'Mountain View, CA', zipCode: '94043', phone: '+1 650-253-0000', isDefault: true }
      ];
      setAddresses(defaults);
      localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify(defaults));
    }

    // Fetch Cards
    const cachedCards = localStorage.getItem(`shopconn_cards_${user.uid}`);
    if (cachedCards) {
      setCards(JSON.parse(cachedCards));
    } else {
      const defaults: CardDetails[] = [
        { id: 'card_1', cardholder: user.displayName || 'JOHN DOE', cardNumber: '•••• •••• •••• 4242', expiry: '12/28', cardType: 'visa', isDefault: true }
      ];
      setCards(defaults);
      localStorage.setItem(`shopconn_cards_${user.uid}`, JSON.stringify(defaults));
    }

    // Load preferences
    setPushOrders(localStorage.getItem('push_orders') !== 'false');
    setPushFollowers(localStorage.getItem('push_followers') !== 'false');
    setPushPromos(localStorage.getItem('push_promos') === 'true');
    setEmailSecurity(localStorage.getItem('email_security') !== 'false');
    setEmailDigest(localStorage.getItem('email_digest') === 'true');
    setAppLanguage(localStorage.getItem('app_language') || 'English (US)');
    setAppCurrency(localStorage.getItem('app_currency') || 'INR (₹)');
    setAppTheme(getSavedTheme());

  }, [user, isOpen]);

  const handleToggleTheme = (theme: 'light' | 'dark') => {
    setAppTheme(theme);
    applyTheme(theme);
  };

  const handleDeleteAccount = async () => {
    if (deleteFormConfirmText !== 'DELETE') {
      setDeleteError('Please type "DELETE" to confirm.');
      return;
    }

    setIsDeletingAccount(true);
    setDeleteError(null);

    try {
      if (!user || user.isLocalGuest) throw new Error('No authenticated user found.');

      // Delete all user data from local store
      saveProducts(getProducts().filter(p => p.sellerId !== user.uid));
      setWishlist(user.uid, []);
      saveNotifications(getNotifications().filter(n => n.userId !== user.uid));
      saveFollows(getFollows().filter(f => f.followerId !== user.uid));
      saveReviews(getReviews().filter(r => r.userId !== user.uid));
      const profiles = getProfiles().filter(p => p.uid !== user.uid);
      localStorage.setItem('shopconn_profiles', JSON.stringify(profiles));

      // Log out and close
      await logout();
      setShowDeleteModal(false);
      onClose();
    } catch (err: any) {
      console.error('Account deletion failed:', err);
      setDeleteError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  if (!user || user.isLocalGuest) return null;

  const handleSaveProfile = () => {
    setSavingProfile(true);
    const profile = getProfile(user.uid);
    upsertProfile({ ...(profile || { uid: user.uid, email: user.email, photoURL: user.photoURL, role: 'buyer' }), displayName: profileName, bio: profileBio, phone: profilePhone });
    setTimeout(() => { setSavingProfile(false); setCurrentSubPage(null); }, 600);
  };

  const handleUpdateRole = (newRole: 'buyer' | 'seller') => {
    const profile = getProfile(user.uid);
    if (profile) upsertProfile({ ...profile, role: newRole });
    setProfileRole(newRole);
  };

  const checkUsernameUnique = (usernameToCheck: string, currentUid: string): boolean => {
    if (!usernameToCheck) return true;
    const profiles = getProfiles();
    return !profiles.some(p => p.uid !== currentUid && p.username === usernameToCheck.trim().toLowerCase());
  };

  const handleSaveBusiness = () => {
    const trimmedUsername = shopUsername.trim().toLowerCase();
    if (!trimmedUsername) { setUsernameError('Please enter a unique shop username.'); return; }
    if (trimmedUsername.length < 3) { setUsernameError('Username must be at least 3 characters.'); return; }
    if (!checkUsernameUnique(trimmedUsername, user.uid)) { setUsernameError('This username is already taken. Try another!'); return; }
    setSavingBusiness(true);
    const profile = getProfile(user.uid);
    upsertProfile({ ...(profile || { uid: user.uid, email: user.email, photoURL: user.photoURL }), displayName: shopName, username: trimmedUsername, shopCategory, payoutBank, vacationMode, role: 'seller' });
    setProfileRole('seller');
    setTimeout(() => { setSavingBusiness(false); setCurrentSubPage(null); }, 600);
  };

  // Toggle Toggles
  const handleTogglePref = (key: string, value: boolean, setter: (v: boolean) => void) => {
    setter(value);
    localStorage.setItem(key, String(value));
  };

  // New Address helper
  const handleAddAddress = () => {
    if (!newAddrName || !newAddrStreet || !newAddrCity || !newAddrZip) return;
    const newAddr: Address = {
      id: `addr_${Date.now()}`,
      fullName: newAddrName,
      street: newAddrStreet,
      city: newAddrCity,
      zipCode: newAddrZip,
      phone: newAddrPhone,
      isDefault: addresses.length === 0
    };
    const updated = [...addresses, newAddr];
    setAddresses(updated);
    localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify(updated));

    // Reset fields
    setNewAddrName('');
    setNewAddrStreet('');
    setNewAddrCity('');
    setNewAddrZip('');
    setNewAddrPhone('');
  };

  // Set default shipping address
  const handleSetDefaultAddress = (id: string) => {
    const updated = addresses.map(addr => ({
      ...addr,
      isDefault: addr.id === id
    }));
    setAddresses(updated);
    localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify(updated));
  };

  // Delete Address
  const handleDeleteAddress = (id: string) => {
    const updated = addresses.filter(addr => addr.id !== id);
    if (updated.length > 0 && !updated.find(a => a.isDefault)) {
      updated[0].isDefault = true;
    }
    setAddresses(updated);
    localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify(updated));
  };

  // New Card helper
  const handleAddCard = () => {
    if (!newCardholder || !newCardNumber || !newCardExpiry) return;
    // Simple format check
    const formattedNum = newCardNumber.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
    const maskedNum = '•••• •••• •••• ' + formattedNum.slice(-4);

    const newCard: CardDetails = {
      id: `card_${Date.now()}`,
      cardholder: newCardholder.toUpperCase(),
      cardNumber: maskedNum,
      expiry: newCardExpiry,
      cardType: newCardType,
      isDefault: cards.length === 0
    };
    const updated = [...cards, newCard];
    setCards(updated);
    localStorage.setItem(`shopconn_cards_${user.uid}`, JSON.stringify(updated));

    // Reset
    setNewCardholder('');
    setNewCardNumber('');
    setNewCardExpiry('');
  };

  const handleDeleteCard = (id: string) => {
    const updated = cards.filter(c => c.id !== id);
    if (updated.length > 0 && !updated.find(c => c.isDefault)) {
      updated[0].isDefault = true;
    }
    setCards(updated);
    localStorage.setItem(`shopconn_cards_${user.uid}`, JSON.stringify(updated));
  };

  const handleSetDefaultCard = (id: string) => {
    const updated = cards.map(c => ({
      ...c,
      isDefault: c.id === id
    }));
    setCards(updated);
    localStorage.setItem(`shopconn_cards_${user.uid}`, JSON.stringify(updated));
  };

  // Support enquiry submission
  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryText.trim()) return;
    setInquiryStatus('submitting');
    setTimeout(() => {
      setInquiryStatus('submitted');
      setInquiryText('');
    }, 1200);
  };

  // FAQ lists
  const faqs = [
    { q: "How do I request a refund?", a: "To request a full or partial refund, go to your 'Orders Manager' from the bottom nav or your Profile. Select your completed order and press 'Support Ticket' or send an inquiry inside this page. Shopkeepers typically respond within 12 hours!" },
    { q: "What is shopconn Super+ Prime status?", a: "Super+ Prime status is our premium buyer membership. It unlocks free 2-day priority delivery, immediate payout protection, and custom user flair tags. Toggle Prime status under 'Payments & Subscriptions' to try out premium services." },
    { q: "Is shopping on shopconn safe?", a: "Yes, absolutely. We secure all orders with escrow security. The seller is only paid once the product is successfully delivered or marked safe by the buyer." },
    { q: "Can I sell handmade products?", a: "Yes! shopconn is built directly for local shopkeepers and artisans. Switch to 'Shopkeeper Merchant Account' in Settings to customize your active catalog." }
  ];

  // List of all options for master settings menu
  const menuSections = [
    {
      title: "How You Use Shopconn",
      items: [
        { id: 'profile', title: 'Edit Personal Details', desc: 'Manage your name, bio, and phone number', icon: User, color: 'bg-accent-soft text-accent-text' },
        { id: 'address', title: 'Delivery & Shipping Addresses', desc: 'Configure where your orders should ship', icon: MapPin, color: 'bg-success-soft text-success-text' },
      ]
    },
    {
      title: "Your Preferences & Display",
      items: [
        { id: 'notifications', title: 'Notification Alerts', desc: 'Mute or activate email and push notifications', icon: Bell, color: 'bg-accent-soft text-accent-text' },
        { id: 'languages', title: 'Language & Currency', desc: 'Select preferred locale and transaction values', icon: Globe, color: 'bg-warning-soft text-warning-text' },
        { id: 'display', title: 'Display Theme', desc: 'Switch user interface between light and dark themes', icon: Moon, color: 'bg-subtle text-ink' },
      ]
    },
    {
      title: "Creator / Seller Tools",
      items: [
        { id: 'business', title: 'Merchant Business Settings', desc: 'Become a seller, customize shop name, set payouts', icon: Store, color: 'bg-subtle text-ink' },
      ]
    },
    {
      title: "Security, Privacy & Support",
      items: [
        { id: 'security', title: 'Permissions & Active Sessions', desc: 'Check device logins and system capabilities', icon: Shield, color: 'bg-success-soft text-success-text' },
        { id: 'help', title: 'Customer Support & Help Center', desc: 'Get assistance, read FAQ, generate inquiry tickets', icon: HelpCircle, color: 'bg-warning-soft text-warning-text' },
        { id: 'legal', title: 'Terms of Service & Policies', desc: 'Read legal frameworks and privacy disclosures', icon: FileText, color: 'bg-subtle text-ink-secondary' },
      ]
    }
  ];

  // Filter items if user is searching
  const filteredSections = menuSections.map(sec => {
    const items = sec.items.filter(item => 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.desc.toLowerCase().includes(searchQuery.toLowerCase())
    );
    return { ...sec, items };
  }).filter(sec => sec.items.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-canvas z-[150] flex flex-col"
        >
          {/* Main Navigation bar mimicking social network settings layout */}
          <header className="sticky top-0 bg-canvas border-b border-line-subtle px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] flex items-center justify-between z-10">
            <div className="flex items-center space-x-3">
              {currentSubPage ? (
                <button
                  type="button"
                  aria-label="Back to settings menu"
                  onClick={() => setCurrentSubPage(null)}
                  className="p-2 bg-surface border border-line rounded-xl hover:text-ink cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 text-ink-secondary" />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Close settings"
                  onClick={onClose}
                  className="p-2 bg-surface border border-line rounded-xl hover:text-ink cursor-pointer"
                >
                  <X className="w-5 h-5 text-ink-secondary" />
                </button>
              )}
              <div>
                <h2 className="text-base font-black text-ink tracking-tight">
                  {currentSubPage ? 'Settings Detail' : 'Settings & Privacy'}
                </h2>
                <p className="text-[10px] text-ink-muted uppercase tracking-wider font-extrabold">
                  {currentSubPage ? `${currentSubPage} panel` : 'shopconn client v1.2'}
                </p>
              </div>
            </div>

            {/* Close button always accessible on main header */}
            {!currentSubPage && (
              <div className="flex items-center bg-accent-soft px-3 py-1.5 rounded-full border border-accent-border">
                <Sparkles className="w-3.5 h-3.5 text-accent-text mr-1.5" />
                <span className="text-[10px] font-black text-accent-text uppercase tracking-widest">
                  {profileRole === 'seller' ? 'Pro Merchant' : 'Customer Account'}
                </span>
              </div>
            )}
          </header>

          <div className="flex-1 overflow-hidden relative flex flex-col w-full h-full">
            
            {/* SUBPAGES LOADER */}
            <AnimatePresence mode="wait">
              {!currentSubPage ? (
                /* MAIN MENU VIEW */
                <motion.div
                  key="main-menu"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.15 }}
                  onScroll={(e) => {
                    menuScrollTopRef.current = e.currentTarget.scrollTop;
                  }}
                  ref={(node) => {
                    if (node) {
                      node.scrollTop = menuScrollTopRef.current;
                      setTimeout(() => {
                        if (node) node.scrollTop = menuScrollTopRef.current;
                      }, 0);
                    }
                  }}
                  className="flex-1 overflow-y-auto overscroll-contain w-full max-w-2xl mx-auto px-4 py-6 pb-28 space-y-6 scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth text-left"
                >
                  {/* Instantly styled search settings */}
                  <div className="relative">
                    <Search className="absolute left-4 top-3.5 w-4 h-4 text-ink-muted" />
                    <input
                      type="text"
                      placeholder="Search for preferences, security, help…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-subtle border border-line focus:border-accent-border text-sm py-3.5 pl-11 pr-4 rounded-2xl text-ink-secondary placeholder:text-ink-muted outline-none transition-colors"
                    />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="absolute right-4 top-3.5 text-xs text-ink-secondary hover:text-ink"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Menu section list */}
                  <div className="space-y-6">
                    {filteredSections.map((sec) => (
                      <div key={sec.title} className="space-y-2">
                        <h3 className="text-[11px] font-bold text-ink-muted uppercase tracking-widest pl-2">
                          {sec.title}
                        </h3>

                        <div className="bg-surface border border-line-subtle rounded-3xl overflow-hidden divide-y divide-line-subtle">
                          {sec.items.map((item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.id}
                                onClick={() => setCurrentSubPage(item.id)}
                                className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                              >
                                <div className="flex items-center space-x-3.5 min-w-0">
                                  <div className={cn("p-2.5 rounded-2xl", item.color)}>
                                    <Icon className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0">
                                    <h4 className="text-sm font-bold text-ink tracking-snug block">
                                      {item.title}
                                    </h4>
                                    <p className="text-xs text-ink-muted truncate mt-0.5">
                                      {item.desc}
                                    </p>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-ink-muted flex-shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Log Out & Delete Action Group */}
                  <div className="space-y-2 pt-4">
                    <h3 className="text-[11px] font-bold text-ink-muted uppercase tracking-widest pl-2">
                      Session actions
                    </h3>
                    <div className="bg-surface border border-line-subtle rounded-3xl overflow-hidden">
                      <AnimatePresence mode="wait">
                        {!showLogoutConfirm ? (
                          <motion.button
                            key="logout-btn"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowLogoutConfirm(true)}
                            className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-danger-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
                          >
                            <div className="flex items-center space-x-3.5">
                              <div className="p-2.5 rounded-2xl bg-danger-soft text-danger-text">
                                <LogOut className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-danger-text">Log Out Account</h4>
                                <p className="text-xs text-ink-muted mt-0.5">Clears session securely and signs you out of active databases</p>
                              </div>
                            </div>
                          </motion.button>
                        ) : (
                          <motion.div
                            key="confirm-box"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className="w-full px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left bg-danger-soft"
                          >
                            <div className="flex items-center space-x-3.5">
                              <div className="p-2.5 rounded-2xl bg-danger-soft text-danger-text">
                                <LogOut className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-sm font-black text-ink">Confirm to Log Out</h4>
                                <p className="text-xs text-ink-secondary mt-0.5">Are you sure you want to end your session?</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 self-end sm:self-auto text-xs font-black">
                              <button
                                onClick={() => {
                                  logout();
                                  onClose();
                                }}
                                className="px-4 py-2 bg-danger hover:bg-danger-hover text-accent-fg rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95 shadow-card"
                              >
                                Yes
                              </button>
                              <span className="text-ink-muted font-bold px-1 select-none">__</span>
                              <button
                                onClick={() => setShowLogoutConfirm(false)}
                                className="px-4 py-2 bg-subtle hover:bg-muted text-ink-secondary rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95"
                              >
                                No
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="text-center pt-6 pb-4">
                    <p className="text-[10px] text-ink-muted font-extrabold uppercase tracking-widest">
                      Built for independent creators and shoppers
                    </p>
                    <p className="text-[9px] text-ink-muted mt-1">
                      Secured checkout · Independent creator marketplace
                    </p>
                  </div>
                </motion.div>
              ) : (
                /* NESTED DETAILS SUBPAGE */
                <motion.div
                  key={currentSubPage || "sub-page"}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.15 }}
                  className="flex-1 overflow-y-auto overscroll-contain w-full max-w-2xl mx-auto px-4 py-6 pb-28 space-y-6 scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth text-left"
                >
                  {/* EDIT PROFILE DETAILS */}
                  {currentSubPage === 'profile' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-accent-soft rounded-2xl flex items-center justify-center text-accent-text">
                          <User className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Edit Personal Details</h3>
                          <p className="text-xs text-ink-muted">Modify information that shows to other creators</p>
                        </div>
                      </div>

                      <div className="bg-surface border border-line-subtle p-6 rounded-3xl space-y-4">
                        <div className="flex items-center space-x-4 pb-4 border-b border-line-subtle">
                          {user.photoURL ? (
                            <img 
                              src={user.photoURL} 
                              alt="" 
                              className="w-14 h-14 rounded-2xl object-cover border-2 border-line" 
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl border-2 border-line bg-surface flex items-center justify-center">
                              <User className="w-6 h-6 text-ink-muted" />
                            </div>
                          )}
                          <div>
                            <span className="text-[10px] uppercase font-bold text-ink-muted bg-subtle px-2 py-0.5 rounded-full">
                              Connected Email Account
                            </span>
                            <p className="text-sm font-bold text-ink mt-1">{user.email}</p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-ink-secondary">Full Name</label>
                          <input
                            type="text"
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="Type display name…"
                            className="w-full bg-canvas border border-line rounded-2xl px-4 py-3 text-sm focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-ink-secondary">Merchant/User Bio</label>
                          <textarea
                            value={profileBio}
                            onChange={(e) => setProfileBio(e.target.value)}
                            placeholder="Add a bio to tell users about yourself, your hobbies or items you shop for…"
                            rows={3}
                            className="w-full bg-canvas border border-line rounded-2xl px-4 py-3 text-sm focus:border-accent placeholder:text-ink-muted outline-none transition-colors resize-none"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-ink-secondary">Mobile Phone Number</label>
                          <input
                            type="text"
                            value={profilePhone}
                            onChange={(e) => setProfilePhone(e.target.value)}
                            placeholder="Enter contact number…"
                            className="w-full bg-canvas border border-line rounded-2xl px-4 py-3 text-sm focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                          />
                        </div>

                        <button
                          onClick={handleSaveProfile}
                          disabled={savingProfile}
                          className="w-full bg-accent hover:bg-accent-hover disabled:bg-accent-hover text-accent-fg py-3.5 rounded-2xl text-xs font-extrabold tracking-wider uppercase transition-colors flex items-center justify-center space-x-2 shadow-lg shadow-accent"
                        >
                          {savingProfile ? (
                            <>
                              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-accent-fg border-t-transparent" />
                              <span>Saving Settings…</span>
                            </>
                          ) : (
                            <span>Save personal details</span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* SHIPPING ADDRESSES */}
                  {currentSubPage === 'address' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-success-soft rounded-2xl flex items-center justify-center text-success-text">
                          <MapPin className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Delivery Addresses</h3>
                          <p className="text-xs text-ink-muted">Configure default shipping paths and zip codes</p>
                        </div>
                      </div>

                      {/* Add Address fields */}
                      <div className="bg-surface border border-line-subtle p-5 rounded-3xl space-y-4">
                        <h4 className="text-xs font-black uppercase text-accent-text tracking-wider">Add shipping address</h4>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-ink-muted uppercase">Contact Name</label>
                            <input
                              type="text"
                              value={newAddrName}
                              onChange={(e) => setNewAddrName(e.target.value)}
                              placeholder="Receiver's name"
                              className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2 text-xs focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-ink-muted uppercase">Phone Number</label>
                            <input
                              type="text"
                              value={newAddrPhone}
                              onChange={(e) => setNewAddrPhone(e.target.value)}
                              placeholder="Mobile or office phone"
                              className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2 text-xs focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-ink-muted uppercase">Street Address</label>
                          <input
                            type="text"
                            value={newAddrStreet}
                            onChange={(e) => setNewAddrStreet(e.target.value)}
                            placeholder="Flat/House no, Street Name, Landmark"
                            className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2 text-xs focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-ink-muted uppercase">City & State</label>
                            <input
                              type="text"
                              value={newAddrCity}
                              onChange={(e) => setNewAddrCity(e.target.value)}
                              placeholder="e.g. New York, NY"
                              className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2 text-xs focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-ink-muted uppercase">Pincode / ZIP Code</label>
                            <input
                              type="text"
                              value={newAddrZip}
                              onChange={(e) => setNewAddrZip(e.target.value)}
                              placeholder="6 digits ZIP"
                              className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2 text-xs focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <button
                          onClick={handleAddAddress}
                          className="w-full bg-success hover:bg-success-hover text-accent-fg rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          Add address
                        </button>
                      </div>

                      {/* Display address list */}
                      <div className="space-y-3">
                        <h4 className="text-[11px] font-bold text-ink-muted uppercase tracking-widest pl-1">Your Saved addresses ({addresses.length})</h4>
                        {addresses.map((addr) => (
                          <div 
                            key={addr.id}
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className={cn(
                              "border rounded-2xl p-4.5 text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] relative cursor-pointer",
                              addr.isDefault 
                                ? "bg-success-soft border-success-border" 
                                : "bg-canvas border-line-subtle hover:border-line"
                            )}
                          >
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAddress(addr.id);
                              }}
                              className="absolute top-4 right-4 p-2 bg-canvas hover:bg-danger-soft text-ink-muted hover:text-danger-text border border-line rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>

                            <div className="flex items-start space-x-3 max-w-[85%]">
                              <MapPin className={cn("w-4 h-4 mt-0.5", addr.isDefault ? "text-success-text" : "text-ink-muted")} />
                              <div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-bold text-ink">{addr.fullName}</span>
                                  {addr.isDefault && (
                                    <span className="text-[9px] uppercase font-bold text-success-text bg-success-soft px-2 py-0.5 rounded-full">
                                      Default Delivery path
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{addr.street}</p>
                                <p className="text-xs text-ink-muted">{addr.city}, {addr.zipCode}</p>
                                <p className="text-[11px] font-mono text-ink-muted mt-1.5">{addr.phone}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Payments sub-page layout removed */}

                  {/* NOTIFICATION PREFERENCES */}
                  {currentSubPage === 'notifications' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-accent-soft rounded-2xl flex items-center justify-center text-accent-text">
                          <Bell className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Notification Alerts</h3>
                          <p className="text-xs text-ink-muted">Toggle immediate feed activity and email receipt digests</p>
                        </div>
                      </div>

                      <div className="bg-surface border border-line-subtle rounded-3xl p-6 space-y-6">
                        <div className="space-y-4">
                          <h4 className="text-xs font-black text-accent-text uppercase tracking-widest pl-1">Instant Push Notifications</h4>
                          
                          <div className="flex items-center justify-between py-1">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-ink">Purchase & Order Statements</h5>
                              <p className="text-xs text-ink-muted mt-0.5">Receive immediate status flags when an item is shipped or bought</p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={pushOrders}
                              aria-label="Purchase and order updates"
                              onClick={() => handleTogglePref('push_orders', !pushOrders, setPushOrders)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                                pushOrders ? "bg-accent" : "bg-subtle"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-scrim-fg rounded-full transition-transform duration-300 shadow-sm", pushOrders ? "transform translate-x-5" : "")} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between py-1 border-t border-line-subtle pt-4">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-ink">Followers & Creator Alerts</h5>
                              <p className="text-xs text-ink-muted mt-0.5">Get notified immediately when some shopkeeper follows you back or shares products</p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={pushFollowers}
                              aria-label="Follower and creator alerts"
                              onClick={() => handleTogglePref('push_followers', !pushFollowers, setPushFollowers)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                                pushFollowers ? "bg-accent" : "bg-subtle"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-scrim-fg rounded-full transition-transform duration-300 shadow-sm", pushFollowers ? "transform translate-x-5" : "")} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between py-1 border-t border-line-subtle pt-4">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-ink">Exclusive Promo Alerts</h5>
                              <p className="text-xs text-ink-muted mt-0.5">Occasional banners about curated local flash sales or coupon code discounts</p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={pushPromos}
                              aria-label="Promo alerts"
                              onClick={() => handleTogglePref('push_promos', !pushPromos, setPushPromos)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                                pushPromos ? "bg-accent" : "bg-subtle"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-scrim-fg rounded-full transition-transform duration-300 shadow-sm", pushPromos ? "transform translate-x-5" : "")} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-4 border-t border-line-subtle pt-6">
                          <h4 className="text-xs font-black text-accent-text uppercase tracking-widest pl-1">Email Dispatch Services</h4>

                          <div className="flex items-center justify-between py-1">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-ink font-sans">Payment Receipts & Account Security</h5>
                              <p className="text-xs text-ink-muted mt-0.5">Crucial legal emails notifying about login sessions or payment checkout receipts</p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={emailSecurity}
                              aria-label="Payment receipts and security emails"
                              onClick={() => handleTogglePref('email_security', !emailSecurity, setEmailSecurity)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                                emailSecurity ? "bg-accent" : "bg-subtle"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-scrim-fg rounded-full transition-transform duration-300 shadow-sm", emailSecurity ? "transform translate-x-5" : "")} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between py-1 border-t border-line-subtle pt-4">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-ink font-sans">Curated Marketplace Digest</h5>
                              <p className="text-xs text-ink-muted mt-0.5">Monthly reports highlighting recommended creators near you</p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={emailDigest}
                              aria-label="Marketplace digest emails"
                              onClick={() => handleTogglePref('email_digest', !emailDigest, setEmailDigest)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                                emailDigest ? "bg-accent" : "bg-subtle"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-scrim-fg rounded-full transition-transform duration-300 shadow-sm", emailDigest ? "transform translate-x-5" : "")} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LANGUAGE & REGIONAL SETTINGS */}
                  {currentSubPage === 'languages' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-warning-soft rounded-2xl flex items-center justify-center text-warning-text">
                          <Globe className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Language & Regional Settings</h3>
                          <p className="text-xs text-ink-muted">Configure visual font languages and native pricing values</p>
                        </div>
                      </div>

                      <div className="bg-surface border border-line-subtle rounded-3xl p-6 space-y-5">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-ink-secondary block">Preferred display Language</label>
                          <select
                            value={appLanguage}
                            onChange={(e) => {
                              setAppLanguage(e.target.value);
                              localStorage.setItem('app_language', e.target.value);
                            }}
                            className="w-full bg-canvas border border-line rounded-2xl px-4 py-3.5 text-sm focus:border-accent outline-none transition-colors text-ink"
                          >
                            <option value="English (US)">English (United States)</option>
                            <option value="Spanish (ES)">Español (España)</option>
                            <option value="French (FR)">Français (France)</option>
                            <option value="German (DE)">Deutsch (Deutschland)</option>
                            <option value="Hindi (IN)">हिन्दी (Bharat)</option>
                            <option value="Japanese (JP)">日本語 (Nippon)</option>
                          </select>
                          <p className="text-[10px] text-ink-muted leading-relaxed max-w-md pt-1">
                            This updates structural header headings, buttons and app banners. Posted catalog listings keep their seller's writing.
                          </p>
                        </div>

                        <div className="space-y-1.5 border-t border-line-subtle pt-5">
                          <label className="text-xs font-bold text-ink-secondary block">Default Regional Currency</label>
                          <select
                            value={appCurrency}
                            onChange={(e) => {
                              setAppCurrency(e.target.value);
                              localStorage.setItem('app_currency', e.target.value);
                            }}
                            className="w-full bg-canvas border border-line rounded-2xl px-4 py-3.5 text-sm focus:border-accent outline-none transition-colors text-ink"
                          >
                            <option value="INR (₹)">INR - Indian Rupee (₹)</option>
                          </select>
                          <p className="text-[10px] text-ink-muted leading-relaxed max-w-md pt-1">
                            Pricing values on the feed will reflect automatic conversion filters based on legal billing rules.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DISPLAY THEME SETTINGS */}
                  {currentSubPage === 'display' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-subtle rounded-2xl flex items-center justify-center text-ink">
                          <Moon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Display Theme</h3>
                          <p className="text-xs text-ink-muted">Configure visual appearance, contrast, and eye comfort theme layers</p>
                        </div>
                      </div>

                      <div className="bg-surface border border-line-subtle rounded-3xl p-6 space-y-6">
                        <div>
                          <h4 className="text-sm font-bold text-ink-secondary mb-1">Color Theme Preset</h4>
                          <p className="text-xs text-ink-muted">Choose your preferred visual theme interface style</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          {/* Light Theme Card Option */}
                          <button
                            type="button"
                            onClick={() => handleToggleTheme('light')}
                            className={cn(
                              "relative overflow-hidden rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer group",
                              appTheme === 'light' 
                                ? "border-accent bg-accent-soft shadow-card text-ink" 
                                : "border-line bg-canvas hover:border-line-strong text-ink-secondary hover:text-ink"
                            )}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-black tracking-tight uppercase">Light Mode</span>
                              <div className={cn(
                                "p-1.5 rounded-lg",
                                appTheme === 'light' ? "bg-accent-soft text-accent-text" : "bg-surface text-ink-secondary"
                              )}>
                                <Sun className="w-4 h-4" />
                              </div>
                            </div>
                            
                            {/* Visual light preview mock widget */}
                            <div className="rounded-xl border border-[#e5e5e0] p-2 space-y-1.5 bg-[#fafafa] select-none">
                              <div className="h-2 w-12 bg-[#deddd7] rounded" />
                              <div className="h-6 w-full bg-[#ffffff] rounded border border-[#ecece8] shadow-sm flex items-center px-1.5 justify-between">
                                <span className="text-[8px] font-bold text-[#111113]">Gallery Light</span>
                                <div className="h-2 w-2 rounded-full bg-[#d9384f]" />
                              </div>
                            </div>
                          </button>

                          {/* Dark Theme Card Option */}
                          <button
                            type="button"
                            onClick={() => handleToggleTheme('dark')}
                            className={cn(
                              "relative overflow-hidden rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer group",
                              appTheme === 'dark' 
                                ? "border-accent bg-accent-soft shadow-card text-ink" 
                                : "border-line bg-canvas hover:border-line-strong text-ink-secondary hover:text-ink"
                            )}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-black tracking-tight uppercase">Dark Mode</span>
                              <div className={cn(
                                "p-1.5 rounded-lg",
                                appTheme === 'dark' ? "bg-accent-soft text-accent-text" : "bg-canvas text-ink-secondary"
                              )}>
                                <Moon className="w-4 h-4" />
                              </div>
                            </div>

                            {/* Visual dark preview mock widget */}
                            <div className="rounded-xl border border-[#32323a] p-2 space-y-1.5 bg-[#0f0f11] select-none">
                              <div className="h-2 w-12 bg-[#32323a] rounded" />
                              <div className="h-6 w-full bg-[#17171a] rounded border border-[#24242a] shadow-sm flex items-center px-1.5 justify-between">
                                <span className="text-[8px] font-bold text-[#f5f5f4]">Charcoal Dark</span>
                                <div className="h-2 w-2 rounded-full bg-[#e24359]" />
                              </div>
                            </div>
                          </button>
                        </div>

                        {/* Quick switch summary status text */}
                        <p className="text-[10px] text-ink-muted leading-relaxed pt-2">
                          Switching themes dynamically modifies root Tailwind CSS layout variables, styling variables and contrast ratios for seamless and accessible rendering.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* BUSINESS SETTINGS / SELLER HUB */}
                  {currentSubPage === 'business' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-subtle rounded-2xl flex items-center justify-center text-ink">
                          <Store className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Merchant Business Portal</h3>
                          <p className="text-xs text-ink-muted">Configure catalog status, vacation toggles, and business deposits</p>
                        </div>
                      </div>

                      {profileRole !== 'seller' ? (
                        /* UPGRADE SECTION */
                        <div className="bg-surface border border-line p-8 rounded-3xl text-center space-y-5">
                          <div className="w-16 h-16 bg-accent-soft rounded-3xl flex items-center justify-center mx-auto border border-accent-border">
                            <Store className="w-8 h-8 text-accent-text" />
                          </div>
                          <div>
                            <h4 className="text-xl font-black text-ink">Become a shopconn Seller</h4>
                            <p className="text-xs text-ink-muted max-w-xs mx-auto mt-1 leading-relaxed">
                              Start selling your handmade goods, paintings, candles, and vintage pieces to local shoppers immediately!
                            </p>
                          </div>
                          <button
                            onClick={() => handleUpdateRole('seller')}
                            className="px-6 py-3 bg-accent hover:bg-accent-hover text-accent-fg rounded-xl text-xs font-bold uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                          >
                            Activate Seller Account
                          </button>
                        </div>
                      ) : (
                        /* BUSINESS FORM SECTION */
                        <div className="space-y-4">
                          <div className="bg-success-soft border border-success-border rounded-2xl p-4 flex gap-3 text-left">
                            <Check className="w-5 h-5 text-success-text mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-ink">Shopkeeper Account is active</p>
                              <p className="text-[10px] text-ink-muted mt-0.5">Your listings are visible to local patrons inside primary filters.</p>
                            </div>
                          </div>

                          <div className="bg-surface border border-line-subtle p-6 rounded-3xl space-y-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-ink-secondary">Shop / Boutique Name</label>
                              <input
                                type="text"
                                value={shopName}
                                onChange={(e) => setShopName(e.target.value)}
                                placeholder="Type your shop title…"
                                className="w-full bg-canvas border border-line rounded-2xl px-4 py-3 text-sm focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-ink-secondary">Shop Username</label>
                                <span className="text-[10px] text-ink-muted lowercase normal-case">Letters, numbers, '.', '_' only</span>
                              </div>
                              <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted text-sm font-bold font-sans">@</span>
                                <input
                                  type="text"
                                  required
                                  maxLength={30}
                                  value={shopUsername}
                                  onChange={(e) => {
                                    const val = e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
                                    setShopUsername(val);
                                    setUsernameError('');
                                  }}
                                  placeholder="my_shop"
                                  className="w-full bg-canvas border border-line rounded-2xl pl-8 pr-4 py-3 text-sm focus:border-accent placeholder:text-ink-muted outline-none transition-colors"
                                />
                              </div>
                              {usernameError && (
                                <p className="text-danger-text text-xs mt-1 font-semibold flex items-center gap-1.5">
                                  <AlertCircle className="w-3.5 h-3.5" /> {usernameError}
                                </p>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-ink-secondary block">Core Store Category</label>
                              <select
                                value={shopCategory}
                                onChange={(e) => setShopCategory(e.target.value)}
                                className="w-full bg-canvas border border-line rounded-2xl px-4 py-3 text-sm focus:border-accent outline-none transition-colors text-ink"
                              >
                                <option value="Handmade Crafts">Handmade Crafts & Gifts</option>
                                <option value="Vintage Clothing">Vintage Clothing & Apparel</option>
                                <option value="Custom Jewelry">Custom Jewelry & Accessories</option>
                                <option value="Paintings & Fine Art">Paintings & Fine Art</option>
                                <option value="Interior & Candle Decor">Interior & Candle Decor</option>
                              </select>
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-ink-secondary">Bank IBAN/Account for Payouts</label>
                              <input
                                type="text"
                                value={payoutBank}
                                onChange={(e) => setPayoutBank(e.target.value)}
                                placeholder="e.g. US42 CCFD 0404 9090 12"
                                className="w-full bg-canvas border border-line rounded-2xl px-4 py-3 text-sm focus:border-accent placeholder:text-ink-muted outline-none transition-colors font-mono"
                              />
                              <p className="text-[9px] text-ink-muted leading-relaxed pl-1 pt-0.5">
                                Funds received from buyers are kept secure in escrow and immediately paid out to this bank once delivered.
                              </p>
                            </div>

                            <div className="flex items-center justify-between py-3 border-t border-line-subtle mt-2">
                              <div className="max-w-[70%]">
                                <h5 className="text-xs font-bold text-ink">Vacation / Inactive Mode</h5>
                                <p className="text-[10px] text-ink-muted mt-0.5">Temporarily hide all your products from buyers search results until you return</p>
                              </div>
                              <button
                                type="button"
                              role="switch"
                              aria-checked={vacationMode}
                              aria-label="Vacation mode"
                              onClick={() => setVacationMode(!vacationMode)}
                                className={cn(
                                  "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                                  vacationMode ? "bg-warning" : "bg-subtle"
                                )}
                              >
                                <div className={cn("w-5 h-5 bg-scrim-fg rounded-full transition-transform duration-300 shadow-sm", vacationMode ? "transform translate-x-5" : "")} />
                              </button>
                            </div>

                            <button
                              onClick={handleSaveBusiness}
                              disabled={savingBusiness}
                              className="w-full bg-accent hover:bg-accent-hover text-accent-fg rounded-2xl py-3.5 text-xs font-extrabold uppercase tracking-widest transition-colors flex items-center justify-center space-x-2"
                            >
                              {savingBusiness ? (
                                <>
                                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-accent-fg border-t-transparent" />
                                  <span>Saving Business settings…</span>
                                </>
                              ) : (
                                <span>Save business settings</span>
                              )}
                            </button>

                            <button
                              onClick={() => {
                                if (confirm("Temporarily deactivate seller tools? Your active listings will remain offline.")) {
                                  handleUpdateRole('buyer');
                                }
                              }}
                              className="w-full text-center text-xs text-danger-text hover:text-danger-text font-bold bg-canvas border border-line-subtle rounded-xl py-2 mt-2 transition-colors duration-200"
                            >
                              Switch Back to Buyer Mode
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SECURITY AND DEVICE ACTIVE SESSIONS */}
                  {currentSubPage === 'security' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-success-soft rounded-2xl flex items-center justify-center text-success-text">
                          <Shield className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Permissions & Security</h3>
                          <p className="text-xs text-ink-muted">Check device security flags and active framework capabilities</p>
                        </div>
                      </div>

                      <div className="bg-surface border border-line-subtle rounded-3xl p-6 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-black uppercase text-accent-text tracking-wider">
                            Where You&apos;re Logged In (Max 10 Devices)
                          </h4>
                          {sessionsQuery.data && sessionsQuery.data.length > 1 && (
                            <button
                              type="button"
                              disabled={logoutAllMutation.isPending}
                              onClick={() => logoutAllMutation.mutate(true)}
                              className="text-[11px] font-bold text-danger-text hover:text-danger-text cursor-pointer disabled:opacity-50"
                            >
                              {logoutAllMutation.isPending
                                ? 'Signing out…'
                                : 'Log out other devices'}
                            </button>
                          )}
                        </div>

                        <div className="space-y-3">
                          {sessionsQuery.isLoading && (
                            <div className="flex items-center gap-2 text-xs text-ink-secondary py-3">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Loading active devices...</span>
                            </div>
                          )}

                          {sessionsQuery.data && sessionsQuery.data.length > 0 ? (
                            sessionsQuery.data.map((session) => (
                              <div
                                key={session.id}
                                className="bg-canvas p-4 rounded-2xl border border-line-subtle flex justify-between items-center gap-3 text-left"
                              >
                                <div className="flex gap-3 min-w-0">
                                  <Laptop className="w-5 h-5 text-success-text mt-0.5 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-ink truncate">
                                      {session.deviceName}
                                    </p>
                                    <p className="text-[10px] text-ink-muted mt-1 flex items-center gap-1.5 flex-wrap">
                                      <span
                                        className={cn(
                                          'w-1.5 h-1.5 rounded-full',
                                          session.isCurrent
                                            ? 'bg-success animate-pulse'
                                            : 'bg-line-strong',
                                        )}
                                      />
                                      <span className="uppercase">{session.platform}</span>
                                      {session.ipAddress && <span>• {session.ipAddress}</span>}
                                      <span>
                                        • Last active{' '}
                                        {new Date(session.lastUsedAt).toLocaleDateString()}
                                      </span>
                                    </p>
                                  </div>
                                </div>

                                {session.isCurrent ? (
                                  <span className="text-[9px] uppercase font-bold text-success-text bg-success-soft px-2.5 py-1 rounded-full shrink-0">
                                    CURRENT
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={revokeSessionMutation.isPending}
                                    onClick={() => revokeSessionMutation.mutate(session.id)}
                                    className="text-[10px] uppercase font-bold text-danger-text hover:text-danger-text bg-danger-soft border border-danger-border px-2.5 py-1 rounded-xl shrink-0 cursor-pointer disabled:opacity-50"
                                  >
                                    Log Out
                                  </button>
                                )}
                              </div>
                            ))
                          ) : (
                            !sessionsQuery.isLoading && (
                              <p className="text-xs text-ink-muted">
                                No active device sessions recorded yet. Sign in with the backend
                                connected to track devices.
                              </p>
                            )
                          )}
                        </div>

                        <div className="pt-4 border-t border-line-subtle space-y-4">
                          <h4 className="text-xs font-black uppercase text-accent-text tracking-wider">System Permissions</h4>
                          
                          <div className="space-y-2.5">
                            <div className="flex justify-between items-center py-1">
                              <span className="text-xs font-bold text-ink-secondary">Google Calendar Auth API</span>
                              <span className="text-[10px] font-bold text-ink-secondary bg-surface border border-line px-2.5 py-1 rounded-lg">GRANTED</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-line-subtle pt-2.5">
                              <span className="text-xs font-bold text-ink-secondary">Location Geolocation</span>
                              <span className="text-[10px] font-bold text-ink-secondary bg-surface border border-line px-2.5 py-1 rounded-lg">ALLOWED</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-line-subtle pt-2.5">
                              <span className="text-xs font-bold text-ink-secondary">Firestore Escrow Database</span>
                              <span className="text-[10px] font-bold text-success-text bg-success-soft px-2.5 py-1 rounded-lg">SECURE</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* DANGER ZONE - DELETE ACCOUNT */}
                      <div className="bg-danger-soft/60 border border-danger-border rounded-3xl p-6 space-y-4">
                        <div className="flex gap-4 items-start">
                          <div className="w-10 h-10 bg-danger-soft rounded-xl flex items-center justify-center text-danger-text flex-shrink-0">
                            <Trash2 className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-danger-text">Danger Zone</h4>
                            <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                              Permanently delete your shopconn account, including all saved addresses, payment methods, profile details, and listings. This action is irreversible.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteFormConfirmText('');
                            setDeleteError(null);
                            setShowDeleteModal(true);
                          }}
                          className="w-full bg-danger-soft hover:bg-danger border border-danger-border text-danger-text hover:text-accent-fg py-3 rounded-2xl font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer text-center flex items-center justify-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete My Account</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CUSTOMER SUPPORT / LIVE HELPER */}
                  {currentSubPage === 'help' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-warning-soft rounded-2xl flex items-center justify-center text-warning-text">
                          <HelpCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Help Center & Support</h3>
                          <p className="text-xs text-ink-muted">Read frequent answers or write a service ticket</p>
                        </div>
                      </div>

                      {/* Expandable FAQs (Click to open) */}
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-black uppercase text-accent-text tracking-wider pl-1">Frequently Asked Questions</h4>
                        {faqs.map((faq, idx) => (
                          <div 
                            key={idx} 
                            className="bg-surface border border-line-subtle rounded-2xl overflow-hidden transition-[transform,background-color,border-color,color,opacity,box-shadow] text-left"
                          >
                            <button
                              id={`settings-faq-btn-${idx}`}
                              onClick={() => setExpandedFAQ(expandedFAQ === idx ? null : idx)}
                              className="w-full px-4 py-3.5 flex justify-between items-center font-bold text-sm text-ink hover:text-ink"
                            >
                              <span>{faq.q}</span>
                              <ChevronRight className={cn("w-4 h-4 text-ink-muted transition-transform duration-200", expandedFAQ === idx ? "transform rotate-90" : "")} />
                            </button>
                            {expandedFAQ === idx && (
                              <div className="px-4 pb-4 text-xs text-ink-secondary leading-relaxed pt-1 select-none border-t border-line-subtle">
                                {faq.a}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Submit Support Ticket Inquiry */}
                      <div className="bg-surface border border-line-subtle p-5 rounded-3xl text-left space-y-4">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-5 h-5 text-warning-text" />
                          <h4 className="text-xs font-black uppercase text-ink tracking-wider">Generate Support Ticket</h4>
                        </div>
                        
                        {inquiryStatus === 'submitted' ? (
                          <div className="bg-success-soft border border-success-border rounded-2xl p-5 text-center space-y-3.5">
                            <div className="w-10 h-10 rounded-full bg-success-soft flex items-center justify-center mx-auto border border-success-border">
                              <Check className="w-5 h-5 text-success-text" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-ink">Inquiry Sent Successfully!</p>
                              <p className="text-xs text-ink-muted mt-1 max-w-[280px] mx-auto leading-relaxed">
                                Ticket ID #HS-{Math.floor(Math.random() * 900000 + 100000)} has been registered. An admin will respond via email shortly.
                              </p>
                            </div>
                            <button
                              onClick={() => setInquiryStatus('idle')}
                              className="px-4 py-1.5 bg-canvas border border-line-subtle hover:border-line text-xs font-bold text-ink-secondary hover:text-ink rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                            >
                              Write another ticket
                            </button>
                          </div>
                        ) : (
                          <form onSubmit={handleSubmitInquiry} className="space-y-3.5">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-ink-muted uppercase">Reason Category</label>
                              <select
                                value={inquirySubject}
                                onChange={(e) => setInquirySubject(e.target.value)}
                                className="w-full bg-canvas border border-line rounded-xl px-3 py-2 text-xs text-ink focus:border-accent outline-none"
                              >
                                <option value="Order Issue & Refund">Order / Purchase Issue</option>
                                <option value="Payment / Escrow fail">Billing & Checkout Card Refund</option>
                                <option value="Shopkeeper Listing setup">Creator Catalog & Account Upgrade</option>
                                <option value="App Glitch / Report Bug">Reporting System Bugs or Abuse</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-ink-muted uppercase">Describe Your Problem</label>
                              <textarea
                                value={inquiryText}
                                onChange={(e) => setInquiryText(e.target.value)}
                                placeholder="Describe exactly what happened so our customer support agents can review your logs…"
                                rows={4}
                                required
                                className="w-full bg-canvas border border-line rounded-xl px-3 py-2.5 text-xs text-ink-secondary placeholder:text-ink-muted focus:border-accent outline-none resize-none"
                              />
                            </div>

                            <button
                              type="submit"
                              disabled={inquiryStatus === 'submitting'}
                              className="w-full bg-cta hover:bg-cta-hover text-cta-fg rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center space-x-1.5"
                            >
                              {inquiryStatus === 'submitting' ? (
                                <>
                                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-accent-fg border-t-transparent" />
                                  <span>Submitting Ticket…</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Submit service inquiry</span>
                                </>
                              )}
                            </button>
                          </form>
                        )}
                      </div>
                    </div>
                  )}

                  {/* LEGAL TERMS AND POLICIES */}
                  {currentSubPage === 'legal' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-subtle rounded-2xl flex items-center justify-center text-ink-secondary">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-ink">Terms of Service & Policies</h3>
                          <p className="text-xs text-ink-muted">Read legal compliance terms and marketplace disclosures</p>
                        </div>
                      </div>

                      <div className="bg-surface border border-line-subtle rounded-3xl p-6 text-left space-y-4">
                        <div className="space-y-2">
                          <h4 className="text-xs font-black uppercase text-accent-text tracking-wider">1. Escrow Payout Policy</h4>
                          <p className="text-xs text-ink-secondary leading-relaxed">
                            To ensure high protective reliability, payments made for handmade catalog listings or artifacts are kept locked in shopconn's escrow wallet. Cash release happens only once the buyer confirms delivery of physical items.
                          </p>
                        </div>

                        <div className="space-y-2 border-t border-line-subtle pt-4">
                          <h4 className="text-xs font-black uppercase text-accent-text tracking-wider">2. Prohibited Items list</h4>
                          <p className="text-xs text-ink-secondary leading-relaxed">
                            Creators are strictly forbidden from selling commercial industrial replicas, manufactured drop-shipped plastics, toxic ingredients, weapons, fake goods or prescription medications. All listings must be hand-assembled, vintage curations or fine art.
                          </p>
                        </div>

                        <div className="space-y-2 border-t border-line-subtle pt-4">
                          <h4 className="text-xs font-black uppercase text-accent-text tracking-wider">3. Personal Privacy GDPR</h4>
                          <p className="text-xs text-ink-secondary leading-relaxed">
                            Your email accounts, bio text, and credit credentials are kept encrypted using Google Firestore security walls. We never sell profile metadata to third party advertising networks.
                          </p>
                        </div>
                        
                        {profileRole === 'admin' && <AdminLogistics />}
                      </div>
                    </div>
                  )}

                  {/* Master Subpage footer back option */}
                  <div className="pt-4 border-t border-line-subtle">
                    <button
                      onClick={() => setCurrentSubPage(null)}
                      className="w-full py-3 bg-surface hover:bg-subtle border border-line rounded-xl font-bold text-xs text-ink-secondary transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center space-x-1.5"
                    >
                      <ChevronLeft className="w-4 h-4 text-ink-muted" />
                      <span>Back to Settings and features</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Account Deletion Confirmation Modal Overlay */}
          <AnimatePresence>
            {showDeleteModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-backdrop backdrop-blur-md z-[200] flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 15 }}
                  transition={{ type: "spring", duration: 0.4 }}
                  className="bg-elevated border border-line rounded-3xl p-6 max-w-md w-full shadow-modal relative space-y-5"
                >
                  {/* Alert Icon & Header */}
                  <div className="flex items-center gap-3 text-danger-text">
                    <div className="p-2.5 bg-danger-soft rounded-2xl">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-ink text-left">Delete Account?</h3>
                      <p className="text-xs text-danger-text font-medium text-left">This operation is irreversible</p>
                    </div>
                  </div>

                  {/* Warning explanations */}
                  <div className="space-y-2 text-xs text-ink-secondary leading-relaxed bg-subtle p-4 rounded-2xl border border-line-subtle text-left">
                    <p>
                      Deleting your profile immediately removes your listing catalog, saved locations, private preferences, active shopping tokens, and system authentication keys from shopconn secure hosts.
                    </p>
                    <p className="font-semibold text-ink-secondary">
                      You will lose all active transaction histories and escrow records forever.
                    </p>
                  </div>

                  {/* Confirm Text Check */}
                  <div className="space-y-2 text-left">
                    <label className="block text-[10px] font-black uppercase text-ink-muted tracking-widest pl-1">
                      Type <span className="text-danger-text font-extrabold pr-0.5 font-mono">DELETE</span> to confirm
                    </label>
                    <input
                      type="text"
                      placeholder="DELETE"
                      value={deleteFormConfirmText}
                      onChange={(e) => setDeleteFormConfirmText(e.target.value)}
                      className="w-full bg-surface border border-line hover:border-line focus:border-danger py-3.5 px-4 rounded-2xl text-center text-sm font-black font-mono text-ink outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow] placeholder:text-ink-muted placeholder:font-sans placeholder:font-normal"
                    />
                  </div>

                  {/* Error messages if any */}
                  {deleteError && (
                    <div className="bg-danger-soft border border-danger-border p-3.5 rounded-2xl flex gap-2.5 items-start text-[11px] text-danger-text leading-relaxed text-left">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-danger-text" />
                      <span>{deleteError}</span>
                    </div>
                  )}

                  {/* Actions Grid */}
                  <div className="grid grid-cols-2 gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(false)}
                      disabled={isDeletingAccount}
                      className="bg-surface hover:bg-subtle border border-line text-ink-secondary hover:text-ink py-3 px-4 rounded-2xl font-bold text-xs tracking-wider uppercase transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      disabled={isDeletingAccount || deleteFormConfirmText !== 'DELETE'}
                      className={cn(
                        "bg-danger hover:bg-danger-hover active:scale-95 text-accent-fg py-3 px-4 rounded-2xl font-bold text-xs tracking-wider uppercase transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer flex items-center justify-center gap-2",
                        (deleteFormConfirmText !== 'DELETE' || isDeletingAccount) ? "opacity-40 cursor-not-allowed bg-danger-soft text-danger-text border border-danger-border" : ""
                      )}
                    >
                      {isDeletingAccount ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Deleting…</span>
                        </>
                      ) : (
                        <span>Delete</span>
                      )}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
