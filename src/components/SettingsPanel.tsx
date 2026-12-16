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
  const [appTheme, setAppTheme] = useState('dark');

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
    setAppTheme(localStorage.getItem('app_theme') || 'dark');

  }, [user, isOpen]);

  const handleToggleTheme = (theme: 'light' | 'dark') => {
    setAppTheme(theme);
    localStorage.setItem('app_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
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
        { id: 'profile', title: 'Edit Personal Details', desc: 'Manage your name, bio, and phone number', icon: User, color: 'bg-purple-500/10 text-purple-400' },
        { id: 'address', title: 'Delivery & Shipping Addresses', desc: 'Configure where your orders should ship', icon: MapPin, color: 'bg-emerald-500/10 text-emerald-400' },
      ]
    },
    {
      title: "Your Preferences & Display",
      items: [
        { id: 'notifications', title: 'Notification Alerts', desc: 'Mute or activate email and push notifications', icon: Bell, color: 'bg-pink-500/10 text-pink-400' },
        { id: 'languages', title: 'Language & Currency', desc: 'Select preferred locale and transaction values', icon: Globe, color: 'bg-amber-500/10 text-amber-400' },
        { id: 'display', title: 'Display Theme', desc: 'Switch user interface between light and dark themes', icon: Moon, color: 'bg-indigo-500/10 text-indigo-400' },
      ]
    },
    {
      title: "Creator / Seller Tools",
      items: [
        { id: 'business', title: 'Merchant Business Settings', desc: 'Become a seller, customize shop name, set payouts', icon: Store, color: 'bg-sky-500/10 text-sky-400' },
      ]
    },
    {
      title: "Security, Privacy & Support",
      items: [
        { id: 'security', title: 'Permissions & Active Sessions', desc: 'Check device logins and system capabilities', icon: Shield, color: 'bg-teal-500/10 text-teal-400' },
        { id: 'help', title: 'Customer Support & Help Center', desc: 'Get assistance, read FAQ, generate inquiry tickets', icon: HelpCircle, color: 'bg-orange-500/10 text-orange-400' },
        { id: 'legal', title: 'Terms of Service & Policies', desc: 'Read legal frameworks and privacy disclosures', icon: FileText, color: 'bg-zinc-500/10 text-zinc-400' },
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
          className="fixed inset-0 bg-black/90 backdrop-blur-md z-[150] flex flex-col"
        >
          {/* Main Navigation bar mimicking social network settings layout */}
          <header className="sticky top-0 bg-zinc-950 border-b border-zinc-900 px-4 py-4 flex items-center justify-between z-10">
            <div className="flex items-center space-x-3">
              {currentSubPage ? (
                <button 
                  onClick={() => setCurrentSubPage(null)} 
                  className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl hover:text-white"
                >
                  <ChevronLeft className="w-5 h-5 text-zinc-400" />
                </button>
              ) : (
                <button 
                  onClick={onClose} 
                  className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl hover:text-white"
                >
                  <X className="w-5 h-5 text-zinc-400" />
                </button>
              )}
              <div>
                <h2 className="text-base font-black text-white tracking-tight">
                  {currentSubPage ? 'Settings Detail' : 'Settings & Privacy'}
                </h2>
                <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-extrabold">
                  {currentSubPage ? `${currentSubPage} panel` : 'shopconn client v1.2'}
                </p>
              </div>
            </div>

            {/* Close button always accessible on main header */}
            {!currentSubPage && (
              <div className="flex items-center bg-purple-950/20 px-3 py-1.5 rounded-full border border-purple-900/30">
                <Sparkles className="w-3.5 h-3.5 text-purple-400 mr-1.5" />
                <span className="text-[10px] font-black text-purple-300 uppercase tracking-widest">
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
                  className="flex-1 overflow-y-auto w-full max-w-2xl mx-auto px-4 py-6 pb-28 space-y-6 scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth text-left"
                >
                  {/* Instantly styled search settings */}
                  <div className="relative">
                    <Search className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Search for preferences, security, help..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-zinc-900/50 border border-zinc-850 focus:border-purple-500/40 text-sm py-3.5 pl-11 pr-4 rounded-2xl text-zinc-300 placeholder-zinc-500 outline-none transition-colors"
                    />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="absolute right-4 top-3.5 text-xs text-zinc-400 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Menu section list */}
                  <div className="space-y-6">
                    {filteredSections.map((sec) => (
                      <div key={sec.title} className="space-y-2">
                        <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest pl-2">
                          {sec.title}
                        </h3>

                        <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl overflow-hidden divide-y divide-zinc-900/50">
                          {sec.items.map((item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.id}
                                onClick={() => setCurrentSubPage(item.id)}
                                className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-zinc-900/40 transition-colors focus:outline-none"
                              >
                                <div className="flex items-center space-x-3.5 min-w-0">
                                  <div className={cn("p-2.5 rounded-2xl", item.color)}>
                                    <Icon className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0">
                                    <h4 className="text-sm font-bold text-white tracking-snug block">
                                      {item.title}
                                    </h4>
                                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                                      {item.desc}
                                    </p>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Log Out & Delete Action Group */}
                  <div className="space-y-2 pt-4">
                    <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest pl-2">
                      Session actions
                    </h3>
                    <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl overflow-hidden">
                      <AnimatePresence mode="wait">
                        {!showLogoutConfirm ? (
                          <motion.button
                            key="logout-btn"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowLogoutConfirm(true)}
                            className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-red-950/10 transition-colors focus:outline-none cursor-pointer"
                          >
                            <div className="flex items-center space-x-3.5">
                              <div className="p-2.5 rounded-2xl bg-red-500/10 text-red-400">
                                <LogOut className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-red-500">Log Out Account</h4>
                                <p className="text-xs text-zinc-500 mt-0.5">Clears session securely and signs you out of active databases</p>
                              </div>
                            </div>
                          </motion.button>
                        ) : (
                          <motion.div
                            key="confirm-box"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className="w-full px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left bg-red-950/15"
                          >
                            <div className="flex items-center space-x-3.5">
                              <div className="p-2.5 rounded-2xl bg-red-500/20 text-red-400 animate-pulse">
                                <LogOut className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-sm font-black text-white">Confirm to Log Out</h4>
                                <p className="text-xs text-zinc-400 mt-0.5">Are you sure you want to end your session?</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 self-end sm:self-auto text-xs font-black">
                              <button
                                onClick={() => {
                                  logout();
                                  onClose();
                                }}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all cursor-pointer active:scale-95 shadow-lg shadow-red-500/20"
                              >
                                Yes
                              </button>
                              <span className="text-zinc-600 font-bold px-1 select-none">__</span>
                              <button
                                onClick={() => setShowLogoutConfirm(false)}
                                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 rounded-xl transition-all cursor-pointer active:scale-95"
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
                    <p className="text-[10px] text-zinc-600 font-extrabold uppercase tracking-widest">
                      Crafted with ❤️ for shopconn shopkeepers
                    </p>
                    <p className="text-[9px] text-zinc-700 mt-1">
                      Encryption secure • GDPR certified • HIPAA policy compliant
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
                  className="flex-1 overflow-y-auto w-full max-w-2xl mx-auto px-4 py-6 pb-28 space-y-6 scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth text-left"
                >
                  {/* EDIT PROFILE DETAILS */}
                  {currentSubPage === 'profile' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center text-purple-400">
                          <User className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Edit Personal Details</h3>
                          <p className="text-xs text-zinc-500">Modify information that shows to other creators</p>
                        </div>
                      </div>

                      <div className="bg-zinc-900/30 border border-zinc-900 p-6 rounded-3xl space-y-4">
                        <div className="flex items-center space-x-4 pb-4 border-b border-zinc-900">
                          {user.photoURL ? (
                            <img 
                              src={user.photoURL} 
                              alt="" 
                              className="w-14 h-14 rounded-2xl object-cover border-2 border-zinc-800" 
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl border-2 border-zinc-800 bg-zinc-900 flex items-center justify-center">
                              <User className="w-6 h-6 text-zinc-500" />
                            </div>
                          )}
                          <div>
                            <span className="text-[10px] uppercase font-bold text-zinc-500 bg-zinc-850 px-2 py-0.5 rounded-full">
                              Connected Email Account
                            </span>
                            <p className="text-sm font-bold text-white mt-1">{user.email}</p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400">Full Name</label>
                          <input
                            type="text"
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="Type display name..."
                            className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3 text-sm focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400">Merchant/User Bio</label>
                          <textarea
                            value={profileBio}
                            onChange={(e) => setProfileBio(e.target.value)}
                            placeholder="Add a bio to tell users about yourself, your hobbies or items you shop for..."
                            rows={3}
                            className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3 text-sm focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors resize-none"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400">Mobile Phone Number</label>
                          <input
                            type="text"
                            value={profilePhone}
                            onChange={(e) => setProfilePhone(e.target.value)}
                            placeholder="Enter contact number..."
                            className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3 text-sm focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                          />
                        </div>

                        <button
                          onClick={handleSaveProfile}
                          disabled={savingProfile}
                          className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white py-3.5 rounded-2xl text-xs font-extrabold tracking-wider uppercase transition-colors flex items-center justify-center space-x-2 shadow-lg shadow-purple-900/30"
                        >
                          {savingProfile ? (
                            <>
                              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                              <span>Saving Settings...</span>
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
                        <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400">
                          <MapPin className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Delivery Addresses</h3>
                          <p className="text-xs text-zinc-500">Configure default shipping paths and zip codes</p>
                        </div>
                      </div>

                      {/* Add Address fields */}
                      <div className="bg-zinc-900/30 border border-zinc-900 p-5 rounded-3xl space-y-4">
                        <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider">Add shipping address</h4>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Contact Name</label>
                            <input
                              type="text"
                              value={newAddrName}
                              onChange={(e) => setNewAddrName(e.target.value)}
                              placeholder="Receiver's name"
                              className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3.5 py-2 text-xs focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Phone Number</label>
                            <input
                              type="text"
                              value={newAddrPhone}
                              onChange={(e) => setNewAddrPhone(e.target.value)}
                              placeholder="Mobile or office phone"
                              className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3.5 py-2 text-xs focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase">Street Address</label>
                          <input
                            type="text"
                            value={newAddrStreet}
                            onChange={(e) => setNewAddrStreet(e.target.value)}
                            placeholder="Flat/House no, Street Name, Landmark"
                            className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3.5 py-2 text-xs focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">City & State</label>
                            <input
                              type="text"
                              value={newAddrCity}
                              onChange={(e) => setNewAddrCity(e.target.value)}
                              placeholder="e.g. New York, NY"
                              className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3.5 py-2 text-xs focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Pincode / ZIP Code</label>
                            <input
                              type="text"
                              value={newAddrZip}
                              onChange={(e) => setNewAddrZip(e.target.value)}
                              placeholder="6 digits ZIP"
                              className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3.5 py-2 text-xs focus:border-purple-500 placeholder-zinc-600 outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <button
                          onClick={handleAddAddress}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          Add address
                        </button>
                      </div>

                      {/* Display address list */}
                      <div className="space-y-3">
                        <h4 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest pl-1">Your Saved addresses ({addresses.length})</h4>
                        {addresses.map((addr) => (
                          <div 
                            key={addr.id}
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className={cn(
                              "border rounded-2xl p-4.5 text-left transition-all relative cursor-pointer",
                              addr.isDefault 
                                ? "bg-emerald-950/10 border-emerald-500/40" 
                                : "bg-zinc-900/20 border-zinc-900 hover:border-zinc-800"
                            )}
                          >
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAddress(addr.id);
                              }}
                              className="absolute top-4 right-4 p-2 bg-zinc-950 hover:bg-red-950/20 text-zinc-500 hover:text-red-400 border border-zinc-850 rounded-xl transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>

                            <div className="flex items-start space-x-3 max-w-[85%]">
                              <MapPin className={cn("w-4 h-4 mt-0.5", addr.isDefault ? "text-emerald-400" : "text-zinc-500")} />
                              <div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-bold text-white">{addr.fullName}</span>
                                  {addr.isDefault && (
                                    <span className="text-[9px] uppercase font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded-full">
                                      Default Delivery path
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{addr.street}</p>
                                <p className="text-xs text-zinc-500">{addr.city}, {addr.zipCode}</p>
                                <p className="text-[11px] font-mono text-zinc-650 mt-1.5">{addr.phone}</p>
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
                        <div className="w-12 h-12 bg-pink-500/10 rounded-2xl flex items-center justify-center text-pink-400">
                          <Bell className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Notification Alerts</h3>
                          <p className="text-xs text-zinc-500">Toggle immediate feed activity and email receipt digests</p>
                        </div>
                      </div>

                      <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl p-6 space-y-6">
                        <div className="space-y-4">
                          <h4 className="text-xs font-black text-purple-400 uppercase tracking-widest pl-1">Instant Push Notifications</h4>
                          
                          <div className="flex items-center justify-between py-1">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-white">Purchase & Order Statements</h5>
                              <p className="text-xs text-zinc-500 mt-0.5">Receive immediate status flags when an item is shipped or bought</p>
                            </div>
                            <button
                              onClick={() => handleTogglePref('push_orders', !pushOrders, setPushOrders)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus:outline-none",
                                pushOrders ? "bg-purple-600" : "bg-zinc-800"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-white rounded-full transition-transform duration-300 shadow", pushOrders ? "transform translate-x-5" : "")} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between py-1 border-t border-zinc-900/50 pt-4">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-white">Followers & Creator Alerts</h5>
                              <p className="text-xs text-zinc-500 mt-0.5">Get notified immediately when some shopkeeper follows you back or shares products</p>
                            </div>
                            <button
                              onClick={() => handleTogglePref('push_followers', !pushFollowers, setPushFollowers)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus:outline-none",
                                pushFollowers ? "bg-purple-600" : "bg-zinc-800"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-white rounded-full transition-transform duration-300 shadow", pushFollowers ? "transform translate-x-5" : "")} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between py-1 border-t border-zinc-900/50 pt-4">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-white">Exclusive Promo Alerts</h5>
                              <p className="text-xs text-zinc-500 mt-0.5">Occasional banners about curated local flash sales or coupon code discounts</p>
                            </div>
                            <button
                              onClick={() => handleTogglePref('push_promos', !pushPromos, setPushPromos)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus:outline-none",
                                pushPromos ? "bg-purple-600" : "bg-zinc-800"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-white rounded-full transition-transform duration-300 shadow", pushPromos ? "transform translate-x-5" : "")} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-4 border-t border-zinc-900 pt-6">
                          <h4 className="text-xs font-black text-purple-400 uppercase tracking-widest pl-1">Email Dispatch Services</h4>

                          <div className="flex items-center justify-between py-1">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-white font-sans">Payment Receipts & Account Security</h5>
                              <p className="text-xs text-zinc-500 mt-0.5">Crucial legal emails notifying about login sessions or payment checkout receipts</p>
                            </div>
                            <button
                              onClick={() => handleTogglePref('email_security', !emailSecurity, setEmailSecurity)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus:outline-none",
                                emailSecurity ? "bg-purple-600" : "bg-zinc-800"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-white rounded-full transition-transform duration-300 shadow", emailSecurity ? "transform translate-x-5" : "")} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between py-1 border-t border-zinc-900/50 pt-4">
                            <div className="max-w-[75%]">
                              <h5 className="text-sm font-bold text-white font-sans">Curated Marketplace Digest</h5>
                              <p className="text-xs text-zinc-500 mt-0.5">Monthly reports highlighting recommended creators near you</p>
                            </div>
                            <button
                              onClick={() => handleTogglePref('email_digest', !emailDigest, setEmailDigest)}
                              className={cn(
                                "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus:outline-none",
                                emailDigest ? "bg-purple-600" : "bg-zinc-800"
                              )}
                            >
                              <div className={cn("w-5 h-5 bg-white rounded-full transition-transform duration-300 shadow", emailDigest ? "transform translate-x-5" : "")} />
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
                        <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-400">
                          <Globe className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Language & Regional Settings</h3>
                          <p className="text-xs text-zinc-500">Configure visual font languages and native pricing values</p>
                        </div>
                      </div>

                      <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl p-6 space-y-5">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 block">Preferred display Language</label>
                          <select
                            value={appLanguage}
                            onChange={(e) => {
                              setAppLanguage(e.target.value);
                              localStorage.setItem('app_language', e.target.value);
                            }}
                            className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3.5 text-sm focus:border-purple-500 outline-none transition-colors text-zinc-200"
                          >
                            <option value="English (US)">English (United States)</option>
                            <option value="Spanish (ES)">Español (España)</option>
                            <option value="French (FR)">Français (France)</option>
                            <option value="German (DE)">Deutsch (Deutschland)</option>
                            <option value="Hindi (IN)">हिन्दी (Bharat)</option>
                            <option value="Japanese (JP)">日本語 (Nippon)</option>
                          </select>
                          <p className="text-[10px] text-zinc-500 leading-relaxed max-w-md pt-1">
                            This updates structural header headings, buttons and app banners. Posted catalog listings keep their seller's writing.
                          </p>
                        </div>

                        <div className="space-y-1.5 border-t border-zinc-900 pt-5">
                          <label className="text-xs font-bold text-zinc-400 block">Default Regional Currency</label>
                          <select
                            value={appCurrency}
                            onChange={(e) => {
                              setAppCurrency(e.target.value);
                              localStorage.setItem('app_currency', e.target.value);
                            }}
                            className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3.5 text-sm focus:border-purple-500 outline-none transition-colors text-zinc-200"
                          >
                            <option value="INR (₹)">INR - Indian Rupee (₹)</option>
                          </select>
                          <p className="text-[10px] text-zinc-500 leading-relaxed max-w-md pt-1">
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
                        <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400">
                          <Moon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Display Theme</h3>
                          <p className="text-xs text-zinc-500">Configure visual appearance, contrast, and eye comfort theme layers</p>
                        </div>
                      </div>

                      <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl p-6 space-y-6">
                        <div>
                          <h4 className="text-sm font-bold text-zinc-300 mb-1">Color Theme Preset</h4>
                          <p className="text-xs text-zinc-500">Choose your preferred visual theme interface style</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          {/* Light Theme Card Option */}
                          <button
                            type="button"
                            onClick={() => handleToggleTheme('light')}
                            className={cn(
                              "relative overflow-hidden rounded-2xl border p-4 text-left transition-all cursor-pointer group",
                              appTheme === 'light' 
                                ? "border-purple-500 bg-white shadow-md text-zinc-950" 
                                : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 text-zinc-400 hover:text-white"
                            )}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-black tracking-tight uppercase">Light Mode</span>
                              <div className={cn(
                                "p-1.5 rounded-lg",
                                appTheme === 'light' ? "bg-purple-100 text-purple-600" : "bg-zinc-900 text-zinc-400"
                              )}>
                                <Sun className="w-4 h-4" />
                              </div>
                            </div>
                            
                            {/* Visual light preview mock widget */}
                            <div className="rounded-xl border border-zinc-200/50 p-2 space-y-1.5 bg-zinc-100 select-none">
                              <div className="h-2 w-12 bg-zinc-300 rounded" />
                              <div className="h-6 w-full bg-white rounded border border-zinc-200 shadow-sm flex items-center px-1.5 justify-between">
                                <div className="h-1 text-[8px] font-bold text-zinc-800">Clean Canvas</div>
                                <div className="h-2 w-2 rounded-full bg-purple-500" />
                              </div>
                            </div>
                          </button>

                          {/* Dark Theme Card Option */}
                          <button
                            type="button"
                            onClick={() => handleToggleTheme('dark')}
                            className={cn(
                              "relative overflow-hidden rounded-2xl border p-4 text-left transition-all cursor-pointer group",
                              appTheme === 'dark' 
                                ? "border-purple-500 bg-zinc-900/80 shadow-md text-white md:bg-zinc-900" 
                                : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 text-zinc-400 hover:text-white"
                            )}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-black tracking-tight uppercase">Dark Mode</span>
                              <div className={cn(
                                "p-1.5 rounded-lg",
                                appTheme === 'dark' ? "bg-purple-950 text-purple-400" : "bg-zinc-950 text-zinc-400"
                              )}>
                                <Moon className="w-4 h-4" />
                              </div>
                            </div>

                            {/* Visual dark preview mock widget */}
                            <div className="rounded-xl border border-zinc-800 p-2 space-y-1.5 bg-zinc-950 select-none">
                              <div className="h-2 w-12 bg-zinc-800 rounded" />
                              <div className="h-6 w-full bg-zinc-900 rounded border border-zinc-800/80 shadow-sm flex items-center px-1.5 justify-between">
                                <div className="h-1 text-[8px] font-bold text-zinc-100">Deep Space</div>
                                <div className="h-2 w-2 rounded-full bg-purple-600" />
                              </div>
                            </div>
                          </button>
                        </div>

                        {/* Quick switch summary status text */}
                        <p className="text-[10px] text-zinc-500 leading-relaxed pt-2">
                          Switching themes dynamically modifies root Tailwind CSS layout variables, styling variables and contrast ratios for seamless and accessible rendering.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* BUSINESS SETTINGS / SELLER HUB */}
                  {currentSubPage === 'business' && (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center text-sky-400">
                          <Store className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Merchant Business Portal</h3>
                          <p className="text-xs text-zinc-500">Configure catalog status, vacation toggles, and business deposits</p>
                        </div>
                      </div>

                      {profileRole !== 'seller' ? (
                        /* UPGRADE SECTION */
                        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[36px] text-center space-y-5">
                          <div className="w-16 h-16 bg-purple-900/20 rounded-3xl flex items-center justify-center mx-auto border border-purple-800/25">
                            <Store className="w-8 h-8 text-purple-400" />
                          </div>
                          <div>
                            <h4 className="text-xl font-black text-white">Become a shopconn Seller</h4>
                            <p className="text-xs text-zinc-500 max-w-xs mx-auto mt-1 leading-relaxed">
                              Start selling your handmade goods, paintings, candles, and vintage pieces to local shoppers immediately!
                            </p>
                          </div>
                          <button
                            onClick={() => handleUpdateRole('seller')}
                            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                          >
                            Activate Seller Account
                          </button>
                        </div>
                      ) : (
                        /* BUSINESS FORM SECTION */
                        <div className="space-y-4">
                          <div className="bg-emerald-950/15 border border-emerald-900/20 rounded-2xl p-4 flex gap-3 text-left">
                            <Check className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-white">Shopkeeper Account is active</p>
                              <p className="text-[10px] text-zinc-500 mt-0.5">Your listings are visible to local patrons inside primary filters.</p>
                            </div>
                          </div>

                          <div className="bg-zinc-900/30 border border-zinc-900 p-6 rounded-3xl space-y-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-zinc-400">Shop / Boutique Name</label>
                              <input
                                type="text"
                                value={shopName}
                                onChange={(e) => setShopName(e.target.value)}
                                placeholder="Type your shop title..."
                                className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3 text-sm focus:border-purple-500 placeholder-zinc-655 outline-none transition-colors"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-zinc-400">Shop Username</label>
                                <span className="text-[10px] text-zinc-550 lowercase normal-case">Letters, numbers, '.', '_' only</span>
                              </div>
                              <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-bold font-sans">@</span>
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
                                  className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl pl-8 pr-4 py-3 text-sm focus:border-purple-500 placeholder-zinc-655 outline-none transition-colors"
                                />
                              </div>
                              {usernameError && (
                                <p className="text-red-400 text-xs mt-1 font-semibold flex items-center gap-1.5 animate-pulse">
                                  <AlertCircle className="w-3.5 h-3.5" /> {usernameError}
                                </p>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-zinc-400 block">Core Store Category</label>
                              <select
                                value={shopCategory}
                                onChange={(e) => setShopCategory(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3 text-sm focus:border-purple-500 outline-none transition-colors text-white"
                              >
                                <option value="Handmade Crafts">Handmade Crafts & Gifts</option>
                                <option value="Vintage Clothing">Vintage Clothing & Apparel</option>
                                <option value="Custom Jewelry">Custom Jewelry & Accessories</option>
                                <option value="Paintings & Fine Art">Paintings & Fine Art</option>
                                <option value="Interior & Candle Decor">Interior & Candle Decor</option>
                              </select>
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-zinc-400">Bank IBAN/Account for Payouts</label>
                              <input
                                type="text"
                                value={payoutBank}
                                onChange={(e) => setPayoutBank(e.target.value)}
                                placeholder="e.g. US42 CCFD 0404 9090 12"
                                className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl px-4 py-3 text-sm focus:border-purple-500 placeholder-zinc-650 outline-none transition-colors font-mono"
                              />
                              <p className="text-[9px] text-zinc-550 leading-relaxed pl-1 pt-0.5">
                                Funds received from buyers are kept secure in escrow and immediately paid out to this bank once delivered.
                              </p>
                            </div>

                            <div className="flex items-center justify-between py-3 border-t border-zinc-900/50 mt-2">
                              <div className="max-w-[70%]">
                                <h5 className="text-xs font-bold text-white">Vacation / Inactive Mode</h5>
                                <p className="text-[10px] text-zinc-550 mt-0.5">Temporarily hide all your products from buyers search results until you return</p>
                              </div>
                              <button
                                onClick={() => setVacationMode(!vacationMode)}
                                className={cn(
                                  "w-11 h-6 rounded-full p-0.5 transition-colors relative duration-300 focus:outline-none",
                                  vacationMode ? "bg-amber-600" : "bg-zinc-800"
                                )}
                              >
                                <div className={cn("w-5 h-5 bg-white rounded-full transition-transform duration-300 shadow", vacationMode ? "transform translate-x-5" : "")} />
                              </button>
                            </div>

                            <button
                              onClick={handleSaveBusiness}
                              disabled={savingBusiness}
                              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-2xl py-3.5 text-xs font-extrabold uppercase tracking-widest transition-colors flex items-center justify-center space-x-2"
                            >
                              {savingBusiness ? (
                                <>
                                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                                  <span>Saving Business settings...</span>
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
                              className="w-full text-center text-xs text-red-500 hover:text-red-400 font-bold bg-zinc-950 border border-zinc-900 rounded-xl py-2 mt-2 transition-colors duration-200"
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
                        <div className="w-12 h-12 bg-teal-500/10 rounded-2xl flex items-center justify-center text-teal-400">
                          <Shield className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Permissions & Security</h3>
                          <p className="text-xs text-zinc-500">Check device security flags and active framework capabilities</p>
                        </div>
                      </div>

                      <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl p-6 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider">
                            Where You&apos;re Logged In (Max 10 Devices)
                          </h4>
                          {sessionsQuery.data && sessionsQuery.data.length > 1 && (
                            <button
                              type="button"
                              disabled={logoutAllMutation.isPending}
                              onClick={() => logoutAllMutation.mutate(true)}
                              className="text-[11px] font-bold text-red-400 hover:text-red-300 cursor-pointer disabled:opacity-50"
                            >
                              {logoutAllMutation.isPending
                                ? 'Signing out...'
                                : 'Log out other devices'}
                            </button>
                          )}
                        </div>

                        <div className="space-y-3">
                          {sessionsQuery.isLoading && (
                            <div className="flex items-center gap-2 text-xs text-zinc-400 py-3">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Loading active devices...</span>
                            </div>
                          )}

                          {sessionsQuery.data && sessionsQuery.data.length > 0 ? (
                            sessionsQuery.data.map((session) => (
                              <div
                                key={session.id}
                                className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-900 flex justify-between items-center gap-3 text-left"
                              >
                                <div className="flex gap-3 min-w-0">
                                  <Laptop className="w-5 h-5 text-teal-400 mt-0.5 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-white truncate">
                                      {session.deviceName}
                                    </p>
                                    <p className="text-[10px] text-zinc-500 mt-1 flex items-center gap-1.5 flex-wrap">
                                      <span
                                        className={cn(
                                          'w-1.5 h-1.5 rounded-full',
                                          session.isCurrent
                                            ? 'bg-teal-400 animate-pulse'
                                            : 'bg-zinc-500',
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
                                  <span className="text-[9px] uppercase font-bold text-teal-300 bg-teal-950 px-2.5 py-1 rounded-full shrink-0">
                                    CURRENT
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={revokeSessionMutation.isPending}
                                    onClick={() => revokeSessionMutation.mutate(session.id)}
                                    className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-xl shrink-0 cursor-pointer disabled:opacity-50"
                                  >
                                    Log Out
                                  </button>
                                )}
                              </div>
                            ))
                          ) : (
                            !sessionsQuery.isLoading && (
                              <p className="text-xs text-zinc-500">
                                No active device sessions recorded yet. Sign in with the backend
                                connected to track devices.
                              </p>
                            )
                          )}
                        </div>

                        <div className="pt-4 border-t border-zinc-900 space-y-4">
                          <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider">System Permissions</h4>
                          
                          <div className="space-y-2.5">
                            <div className="flex justify-between items-center py-1">
                              <span className="text-xs font-bold text-zinc-300">Google Calendar Auth API</span>
                              <span className="text-[10px] font-bold text-zinc-400 bg-zinc-900 border border-zinc-850 px-2.5 py-1 rounded-lg">GRANTED</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-zinc-900/50 pt-2.5">
                              <span className="text-xs font-bold text-zinc-300">Location Geolocation</span>
                              <span className="text-[10px] font-bold text-zinc-400 bg-zinc-900 border border-zinc-850 px-2.5 py-1 rounded-lg">ALLOWED</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-zinc-900/50 pt-2.5">
                              <span className="text-xs font-bold text-zinc-300">Firestore Escrow Database</span>
                              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/20 px-2.5 py-1 rounded-lg">SECURE</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* DANGER ZONE - DELETE ACCOUNT */}
                      <div className="bg-red-500/5 border border-red-500/25 rounded-3xl p-6 space-y-4">
                        <div className="flex gap-4 items-start">
                          <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center text-red-500 flex-shrink-0">
                            <Trash2 className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-red-500">Danger Zone</h4>
                            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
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
                          className="w-full bg-red-950/40 hover:bg-red-900/30 border border-red-900/35 text-red-400 py-3 rounded-2xl font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer text-center flex items-center justify-center gap-2"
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
                        <div className="w-12 h-12 bg-orange-500/10 rounded-2xl flex items-center justify-center text-orange-400">
                          <HelpCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Help Center & Support</h3>
                          <p className="text-xs text-zinc-500">Read frequent answers or write a service ticket</p>
                        </div>
                      </div>

                      {/* Expandable FAQs (Click to open) */}
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider pl-1">Frequently Asked Questions</h4>
                        {faqs.map((faq, idx) => (
                          <div 
                            key={idx} 
                            className="bg-zinc-900/30 border border-zinc-900 rounded-2xl overflow-hidden transition-all text-left"
                          >
                            <button
                              id={`settings-faq-btn-${idx}`}
                              onClick={() => setExpandedFAQ(expandedFAQ === idx ? null : idx)}
                              className="w-full px-4 py-3.5 flex justify-between items-center font-bold text-sm text-zinc-200 hover:text-white"
                            >
                              <span>{faq.q}</span>
                              <ChevronRight className={cn("w-4 h-4 text-zinc-500 transition-transform duration-200", expandedFAQ === idx ? "transform rotate-90" : "")} />
                            </button>
                            {expandedFAQ === idx && (
                              <div className="px-4 pb-4 text-xs text-zinc-400 leading-relaxed pt-1 select-none border-t border-zinc-900/30">
                                {faq.a}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Submit Support Ticket Inquiry */}
                      <div className="bg-zinc-900/40 border border-zinc-900 p-5 rounded-3xl text-left space-y-4">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-5 h-5 text-orange-400" />
                          <h4 className="text-xs font-black uppercase text-white tracking-wider">Generate Support Ticket</h4>
                        </div>
                        
                        {inquiryStatus === 'submitted' ? (
                          <div className="bg-emerald-950/20 border border-emerald-900/35 rounded-2xl p-5 text-center space-y-3.5">
                            <div className="w-10 h-10 rounded-full bg-emerald-950 flex items-center justify-center mx-auto border border-emerald-900">
                              <Check className="w-5 h-5 text-emerald-400" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-white">Inquiry Sent Successfully!</p>
                              <p className="text-xs text-zinc-500 mt-1 max-w-[280px] mx-auto leading-relaxed">
                                Ticket ID #HS-{Math.floor(Math.random() * 900000 + 100000)} has been registered. An admin will respond via email shortly.
                              </p>
                            </div>
                            <button
                              onClick={() => setInquiryStatus('idle')}
                              className="px-4 py-1.5 bg-zinc-950 border border-zinc-900 hover:border-zinc-800 text-xs font-bold text-zinc-400 hover:text-white rounded-xl transition-all"
                            >
                              Write another ticket
                            </button>
                          </div>
                        ) : (
                          <form onSubmit={handleSubmitInquiry} className="space-y-3.5">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-zinc-550 uppercase">Reason Category</label>
                              <select
                                value={inquirySubject}
                                onChange={(e) => setInquirySubject(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                              >
                                <option value="Order Issue & Refund">Order / Purchase Issue</option>
                                <option value="Payment / Escrow fail">Billing & Checkout Card Refund</option>
                                <option value="Shopkeeper Listing setup">Creator Catalog & Account Upgrade</option>
                                <option value="App Glitch / Report Bug">Reporting System Bugs or Abuse</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-zinc-550 uppercase">Describe Your Problem</label>
                              <textarea
                                value={inquiryText}
                                onChange={(e) => setInquiryText(e.target.value)}
                                placeholder="Describe exactly what happened so our customer support agents can review your logs..."
                                rows={4}
                                required
                                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2.5 text-xs text-zinc-300 placeholder-zinc-700 focus:border-purple-500 outline-none resize-none"
                              />
                            </div>

                            <button
                              type="submit"
                              disabled={inquiryStatus === 'submitting'}
                              className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center space-x-1.5"
                            >
                              {inquiryStatus === 'submitting' ? (
                                <>
                                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                                  <span>Submitting Ticket...</span>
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
                        <div className="w-12 h-12 bg-zinc-500/10 rounded-2xl flex items-center justify-center text-zinc-400">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white">Terms of Service & Policies</h3>
                          <p className="text-xs text-zinc-500">Read legal compliance terms and marketplace disclosures</p>
                        </div>
                      </div>

                      <div className="bg-zinc-900/30 border border-zinc-900 rounded-3xl p-6 text-left space-y-4">
                        <div className="space-y-2">
                          <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider">1. Escrow Payout Policy</h4>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            To ensure high protective reliability, payments made for handmade catalog listings or artifacts are kept locked in shopconn's escrow wallet. Cash release happens only once the buyer confirms delivery of physical items.
                          </p>
                        </div>

                        <div className="space-y-2 border-t border-zinc-900 pt-4">
                          <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider">2. Prohibited Items list</h4>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Creators are strictly forbidden from selling commercial industrial replicas, manufactured drop-shipped plastics, toxic ingredients, weapons, fake goods or prescription medications. All listings must be hand-assembled, vintage curations or fine art.
                          </p>
                        </div>

                        <div className="space-y-2 border-t border-zinc-900 pt-4">
                          <h4 className="text-xs font-black uppercase text-purple-400 tracking-wider">3. Personal Privacy GDPR</h4>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Your email accounts, bio text, and credit credentials are kept encrypted using Google Firestore security walls. We never sell profile metadata to third party advertising networks.
                          </p>
                        </div>
                        
                        {profileRole === 'admin' && <AdminLogistics />}
                      </div>
                    </div>
                  )}

                  {/* Master Subpage footer back option */}
                  <div className="pt-4 border-t border-zinc-900">
                    <button
                      onClick={() => setCurrentSubPage(null)}
                      className="w-full py-3 bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 rounded-xl font-bold text-xs text-zinc-300 transition-all flex items-center justify-center space-x-1.5"
                    >
                      <ChevronLeft className="w-4 h-4 text-zinc-500" />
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
                className="fixed inset-0 bg-black/95 backdrop-blur-md z-[200] flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 15 }}
                  transition={{ type: "spring", duration: 0.4 }}
                  className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 max-w-md w-full shadow-2xl relative space-y-5"
                >
                  {/* Alert Icon & Header */}
                  <div className="flex items-center gap-3 text-red-500">
                    <div className="p-2.5 bg-red-500/10 rounded-2xl">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white text-left">Delete Account?</h3>
                      <p className="text-xs text-red-400 font-medium text-left">This operation is irreversible</p>
                    </div>
                  </div>

                  {/* Warning explanations */}
                  <div className="space-y-2 text-xs text-zinc-400 leading-relaxed bg-zinc-900/45 p-4 rounded-2xl border border-zinc-900 text-left">
                    <p>
                      Deleting your profile immediately removes your listing catalog, saved locations, private preferences, active shopping tokens, and system authentication keys from shopconn secure hosts.
                    </p>
                    <p className="font-semibold text-zinc-300">
                      You will lose all active transaction histories and escrow records forever.
                    </p>
                  </div>

                  {/* Confirm Text Check */}
                  <div className="space-y-2 text-left">
                    <label className="block text-[10px] font-black uppercase text-zinc-500 tracking-widest pl-1">
                      Type <span className="text-red-400 font-extrabold pr-0.5 font-mono">DELETE</span> to confirm
                    </label>
                    <input
                      type="text"
                      placeholder="DELETE"
                      value={deleteFormConfirmText}
                      onChange={(e) => setDeleteFormConfirmText(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-850 hover:border-zinc-800 focus:border-red-500/50 py-3.5 px-4 rounded-2xl text-center text-sm font-black font-mono text-white outline-none transition-all placeholder:text-zinc-750 placeholder:font-sans placeholder:font-normal"
                    />
                  </div>

                  {/* Error messages if any */}
                  {deleteError && (
                    <div className="bg-red-950/20 border border-red-900/30 p-3.5 rounded-2xl flex gap-2.5 items-start text-[11px] text-red-400 leading-relaxed text-left">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                      <span>{deleteError}</span>
                    </div>
                  )}

                  {/* Actions Grid */}
                  <div className="grid grid-cols-2 gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(false)}
                      disabled={isDeletingAccount}
                      className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 text-zinc-400 hover:text-white py-3 px-4 rounded-2xl font-bold text-xs tracking-wider uppercase transition-all cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      disabled={isDeletingAccount || deleteFormConfirmText !== 'DELETE'}
                      className={cn(
                        "bg-red-650 hover:bg-red-600 active:scale-95 text-white py-3 px-4 rounded-2xl font-bold text-xs tracking-wider uppercase transition-all cursor-pointer flex items-center justify-center gap-2",
                        (deleteFormConfirmText !== 'DELETE' || isDeletingAccount) ? "opacity-40 cursor-not-allowed bg-red-950/20 text-red-400 border border-red-900/20" : ""
                      )}
                    >
                      {isDeletingAccount ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Deleting...</span>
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
