import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { getProfile, upsertProfile, getProducts, deleteProduct, getFollows, addFollow, removeFollow, getReviews, addReview, getOrders, updateOrder, addNotification, getProfiles } from '../lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Package, ArrowLeft, Star, MessageSquare, Check, Edit2, Save, X, Camera, Image as ImageIcon, PlusSquare, Trash2, Loader2, Store, Pencil, ShoppingBag, Calendar, ChevronRight, AlertCircle, CheckCircle2, TrendingUp, DollarSign, BarChart3, Layers } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
interface Seller {
  uid: string;
  displayName: string;
  photoURL: string;
  bannerURL?: string;
  bio?: string;
  username?: string;
  role: string;
}

interface Product {
  id: string;
  title: string;
  price: number;
  imageUrls: string[];
  category: string;
  createdAt?: string;
  aspectRatio?: 'square' | 'portrait';
  type?: 'post' | 'reel';
  videoUrl?: string;
}

const SellerProfile: React.FC = () => {
  const { sellerId } = useParams<{ sellerId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [seller, setSeller] = useState<Seller | null>(() => {
    if (location.state && location.state.displayName) {
      return {
        uid: sellerId || '',
        displayName: location.state.displayName,
        photoURL: location.state.photoURL || '',
        username: location.state.username || '',
        bio: location.state.bio || '',
        role: 'seller'
      };
    }
    return null;
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [reviews, setReviews] = useState<any[]>([]);
  const [averageRating, setAverageRating] = useState<number | null>(null);
  const [totalReviewsCount, setTotalReviewsCount] = useState(0);
  const [searchParams] = useSearchParams();
  const [soldOrders, setSoldOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'products' | 'reviews' | 'sold'>(
    ['products', 'reviews', 'sold'].includes(searchParams.get('tab') || '')
      ? (searchParams.get('tab') as 'products' | 'reviews' | 'sold')
      : 'products'
  );

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'sold' || tabParam === 'products' || tabParam === 'reviews') {
      setActiveTab(tabParam as 'products' | 'reviews' | 'sold');
    }
  }, [searchParams]);

  // Seller Dashboard moving from Orders page
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [sellerNotesInput, setSellerNotesInput] = useState<{ [orderId: string]: string }>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Create Review modal states
  const [isAddingReview, setIsAddingReview] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Username validation helper
  const checkUsernameUnique = (usernameToCheck: string, currentUid: string): boolean => {
    if (!usernameToCheck) return true;
    const profiles = getProfiles();
    return !profiles.some(p => p.uid !== currentUid && p.username === usernameToCheck.trim().toLowerCase());
  };
  
  // Bio editing state
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [updatingBio, setUpdatingBio] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const bannerInputRef = React.useRef<HTMLInputElement>(null);

  // Shop onboarding/creation states
  const [readyToCreate, setReadyToCreate] = useState(false);
  const [shopName, setShopName] = useState('');
  const [shopUsername, setShopUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [shopBio, setShopBio] = useState('');
  const [shopPhoto, setShopPhoto] = useState('');
  const [shopBanner, setShopBanner] = useState('');
  const [uploadingPhotoInCreation, setUploadingPhotoInCreation] = useState(false);
  const [uploadingBannerInCreation, setUploadingBannerInCreation] = useState(false);
  const [creatingShop, setCreatingShop] = useState(false);

  const creationPhotoInputRef = React.useRef<HTMLInputElement>(null);
  const creationBannerInputRef = React.useRef<HTMLInputElement>(null);

  // Edit Shop Modal states
  const [isEditingShop, setIsEditingShop] = useState(false);
  const [editShopName, setEditShopName] = useState('');
  const [editShopUsername, setEditShopUsername] = useState('');
  const [editUsernameError, setEditUsernameError] = useState('');
  const [editShopBio, setEditShopBio] = useState('');
  const [editShopPhoto, setEditShopPhoto] = useState('');
  const [editShopBanner, setEditShopBanner] = useState('');
  const [uploadingEditPhoto, setUploadingEditPhoto] = useState(false);
  const [uploadingEditBanner, setUploadingEditBanner] = useState(false);
  const [savingShopEdit, setSavingShopEdit] = useState(false);

  const editPhotoInputRef = React.useRef<HTMLInputElement>(null);
  const editBannerInputRef = React.useRef<HTMLInputElement>(null);

  const isOwner = user?.uid === sellerId;

  useEffect(() => {
    if (!sellerId) return;
    try {
      const isCurrentUser = user && user.uid === sellerId;
      if (!isCurrentUser && !seller) {
        setLoading(true);
      } else if (user) {
        setSeller({
          uid: user.uid,
          displayName: user.displayName || '',
          photoURL: user.photoURL || '',
          email: user.email || '',
          role: 'seller'
        } as any);
        setShopName(user.displayName || '');
        setShopPhoto(user.photoURL || '');
      }

      const profile = getProfile(sellerId);
      let loadedSeller: Seller | null = null;
      if (profile) {
        loadedSeller = { ...profile, uid: sellerId } as unknown as Seller;
        setSeller(loadedSeller);
        setBioInput(profile.bio || '');
        setShopName(profile.displayName || '');
        setShopBio(profile.bio || '');
        setShopPhoto(profile.photoURL || '');
        setShopBanner(profile.bannerURL || '');
      }
      setLoading(false);

      const productList = getProducts().filter(p => p.sellerId === sellerId)
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setProducts(productList);

      if (loadedSeller && loadedSeller.role !== 'seller' && productList.length > 0) {
        upsertProfile({ ...(profile as any), role: 'seller' });
        setSeller(prev => prev ? { ...prev, role: 'seller' } : null);
      }

      const follows = getFollows();
      setFollowerCount(follows.filter(f => f.followingId === sellerId).length);

      if (user && !(user as any).isLocalGuest) {
        setIsFollowing(follows.some(f => f.followerId === user.uid && f.followingId === sellerId));
      }

      const reviewsList = getReviews()
        .filter(r => r.sellerId === sellerId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviews(reviewsList);

      let sum = 0, count = 0;
      reviewsList.forEach((rev: any) => { if (typeof rev.rating === 'number') { sum += rev.rating; count++; } });
      setAverageRating(count > 0 ? parseFloat((sum / count).toFixed(1)) : null);
      setTotalReviewsCount(count);
    } catch (error) {
      console.error('Error loading seller profile:', error);
      setLoading(false);
    }
  }, [sellerId, user]);

  // Load sold orders for owner dashboard
  useEffect(() => {
    if (!sellerId || !isOwner || !user) {
      setSoldOrders([]);
      return;
    }
    const orders = getOrders()
      .filter((o: any) => o.sellerId === sellerId)
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setSoldOrders(orders);
  }, [sellerId, isOwner, user]);

  const handlePhotoUploadInCreation = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !isOwner) return;

    setUploadingPhotoInCreation(true);
    try {
      const url = await compressAndConvertToBase64(file);

      if (url) {
        setShopPhoto(url);
      }
    } catch (err) {
      console.error('Photo Profile Creation upload error:', err);
    } finally {
      setUploadingPhotoInCreation(false);
      if (creationPhotoInputRef.current) creationPhotoInputRef.current.value = '';
    }
  };

  const handleBannerUploadInCreation = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !isOwner) return;

    setUploadingBannerInCreation(true);
    try {
      const url = await compressAndConvertToBase64(file);

      if (url) {
        setShopBanner(url);
      }
    } catch (err) {
      console.error('Banner Profile Creation upload error:', err);
    } finally {
      setUploadingBannerInCreation(false);
      if (creationBannerInputRef.current) creationBannerInputRef.current.value = '';
    }
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (user as any).isLocalGuest || !sellerId || !isOwner) return;

    if (!shopName.trim()) {
      setUsernameError('Please enter a shop name.');
      return;
    }

    const trimmedUsername = shopUsername.trim().toLowerCase();
    if (!trimmedUsername) { setUsernameError('Please enter a shop username.'); return; }
    if (trimmedUsername.length < 3) { setUsernameError('Username must be at least 3 characters.'); return; }

    setCreatingShop(true);
    try {
      if (!checkUsernameUnique(trimmedUsername, sellerId)) {
        setUsernameError('This username is already taken. Try another!');
        return;
      }

      const profile = getProfile(sellerId);
      const updatePayload = {
        uid: sellerId,
        email: user.email || '',
        role: 'seller' as const,
        displayName: shopName.trim(),
        username: trimmedUsername,
        bio: shopBio.trim(),
        photoURL: shopPhoto || user.photoURL || '',
        bannerURL: shopBanner || '',
      };
      upsertProfile({ ...(profile || {}), ...updatePayload });
      addNotification({
        userId: sellerId,
        type: 'shop_created',
        message: `Congratulations! Your shop "${updatePayload.displayName}" (@${trimmedUsername}) has been created successfully.`,
        read: false,
      });
      setSeller(prev => prev ? { ...prev, ...updatePayload } : { ...updatePayload });
    } catch (error) {
      console.error('Error creating shop:', error);
    } finally {
      setCreatingShop(false);
    }
  };

  const saveBio = async () => {
    if (!user || (user as any).isLocalGuest || !sellerId || !isOwner) return;
    setUpdatingBio(true);
    try {
      const profile = getProfile(sellerId);
      if (profile) upsertProfile({ ...profile, bio: bioInput });
      setSeller(prev => prev ? { ...prev, bio: bioInput } : null);
      setIsEditingBio(false);
    } catch (error) {
      console.error('Error saving bio:', error);
    } finally {
      setUpdatingBio(false);
    }
  };

  const compressAndConvertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800; // slightly wider for banner
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(event.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.65);
          resolve(compressedBase64);
        };
        img.onerror = () => {
          resolve(event.target?.result as string);
        };
      };
      reader.onerror = () => {
        resolve('');
      };
    });
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !sellerId || !isOwner) return;

    setUploadingBanner(true);
    try {
      const url = await compressAndConvertToBase64(file);

      if (!url) {
        throw new Error('Could not convert or upload banner.');
      }

      const profile = getProfile(sellerId);
      if (profile) upsertProfile({ ...profile, bannerURL: url });
      setSeller(prev => prev ? { ...prev, bannerURL: url } : null);
      console.log('Banner process complete.');
    } catch (err: any) {
      console.error('Banner Total Upload Error:', err);
      triggerToast('Failed to upload banner. Please try again.');
    } finally {
      setUploadingBanner(false);
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!user || (user as any).isLocalGuest || !isOwner) return;

    setIsDeleting(true);
    try {
      deleteProduct(productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
      setProductToDelete(null);
    } catch (error) {
      console.error("Error deleting product:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const openEditShopModal = () => {
    if (!seller) return;
    setEditShopName(seller.displayName || '');
    setEditShopUsername(seller.username || '');
    setEditUsernameError('');
    setEditShopBio(seller.bio || '');
    setEditShopPhoto(seller.photoURL || '');
    setEditShopBanner(seller.bannerURL || '');
    setIsEditingShop(true);
  };

  const handleEditPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !isOwner) return;

    setUploadingEditPhoto(true);
    try {
      const url = await compressAndConvertToBase64(file);

      if (url) {
        setEditShopPhoto(url);
      }
    } catch (err) {
      console.error('Photo Profile Edit upload error:', err);
    } finally {
      setUploadingEditPhoto(false);
      if (editPhotoInputRef.current) editPhotoInputRef.current.value = '';
    }
  };

  const handleEditBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !isOwner) return;

    setUploadingEditBanner(true);
    try {
      const url = await compressAndConvertToBase64(file);

      if (url) {
        setEditShopBanner(url);
      }
    } catch (err) {
      console.error('Banner Profile Edit upload error:', err);
    } finally {
      setUploadingEditBanner(false);
      if (editBannerInputRef.current) editBannerInputRef.current.value = '';
    }
  };

  const handleSaveShopEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (user as any).isLocalGuest || !sellerId || !isOwner) return;

    if (!editShopName.trim()) {
      setEditUsernameError('Please enter a shop name.');
      return;
    }

    const trimmedUsername = editShopUsername.trim().toLowerCase();
    if (!trimmedUsername) {
      setEditUsernameError('Please enter a unique shop username.');
      return;
    }

    if (trimmedUsername.length < 3) {
      setEditUsernameError('Username must be at least 3 characters.');
      return;
    }

    setSavingShopEdit(true);
    try {
      // Validate unique username
      const isUnique = await checkUsernameUnique(trimmedUsername, sellerId);
      if (!isUnique) {
        setEditUsernameError('This username is already taken. Try another!');
        setSavingShopEdit(false);
        return;
      }

      const updatePayload = {
        displayName: editShopName.trim(),
        username: trimmedUsername,
        bio: editShopBio.trim(),
        photoURL: editShopPhoto,
        bannerURL: editShopBanner,
      };
      const profile = getProfile(sellerId);
      if (profile) upsertProfile({ ...profile, ...updatePayload });

      setSeller(prev => prev ? {
        ...prev,
        displayName: updatePayload.displayName,
        username: updatePayload.username,
        bio: updatePayload.bio,
        photoURL: updatePayload.photoURL,
        bannerURL: updatePayload.bannerURL
      } : null);

      setBioInput(updatePayload.bio);
      setIsEditingShop(false);
    } catch (error) {
      console.error('Error saving shop profile:', error);
    } finally {
      setSavingShopEdit(false);
    }
  };

  const renderStars = (rating: number, sizeClass = "w-3.5 h-3.5") => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const fract = rating - fullStars;
    const hasHalfStar = fract >= 0.25 && fract < 0.75;
    const adjustedFullStars = fract >= 0.75 ? fullStars + 1 : fullStars;

    for (let i = 1; i <= 5; i++) {
      if (i <= adjustedFullStars) {
        stars.push(
          <Star key={i} className={`${sizeClass} text-warning fill-warning`} />
        );
      } else if (i === adjustedFullStars + 1 && hasHalfStar) {
        stars.push(
          <div key={i} className="relative inline-block" style={{ width: '1em', height: '1em' }}>
            <Star className={`${sizeClass} text-ink-muted fill-muted absolute inset-0`} />
            <div className="absolute top-0 left-0 overflow-hidden w-1/2 h-full">
              <Star className={`${sizeClass} text-warning fill-warning max-w-none`} />
            </div>
          </div>
        );
      } else {
        stars.push(
          <Star key={i} className={`${sizeClass} text-ink-muted fill-muted`} />
        );
      }
    }
    return <div className="flex gap-0.5 items-center">{stars}</div>;
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (user as any).isLocalGuest || !sellerId || submittingReview) return;

    if (!newReviewComment.trim()) {
      triggerToast('Please write a review comment before submitting.');
      return;
    }

    setSubmittingReview(true);
    try {
      const reviewPayload = {
        productId: products[0]?.id || 'shop_review',
        sellerId: sellerId,
        userId: user.uid,
        userName: user.displayName || 'Anonymous Shopper',
        userPhoto: user.photoURL || '',
        rating: newReviewRating,
        comment: newReviewComment.trim(),
        createdAt: new Date().toISOString()
      };

      const insertedReview = addReview(reviewPayload);
      
      const updatedReviews = [insertedReview, ...reviews];
      setReviews(updatedReviews);

      let sum = 0;
      let count = 0;
      updatedReviews.forEach((rev) => {
        if (typeof rev.rating === 'number') {
          sum += rev.rating;
          count++;
        }
      });
      setAverageRating(count > 0 ? parseFloat((sum / count).toFixed(1)) : null);
      setTotalReviewsCount(count);

      try {
        addNotification({
          userId: sellerId,
          type: 'comment',
          message: `${user.displayName || 'A buyer'} left a ${newReviewRating}-star review for your shop!`,
          senderName: user.displayName || 'A shopper',
          senderPhoto: user.photoURL || '',
          read: false,
        });
      } catch (notifErr) {
        console.warn('Failed to send notification for new review:', notifErr);
      }

      setNewReviewComment('');
      setNewReviewRating(5);
      setIsAddingReview(false);
    } catch (err) {
      console.error('Error adding review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };

  // Seller Actions: Accepts, Packed, Ready, Dispatched, Complete, Reject
  const handleSellerUpdateStatus = async (order: any, nextStatus: any) => {
    try {
      const timestampFieldMap: { [key: string]: string } = {
        accepted: 'acceptedAt',
        packed: 'packedAt',
        ready_for_pickup: 'readyForPickupAt',
        pickup_assigned: 'pickupAssignedAt',
        picked_up: 'pickedUpAt',
        out_for_delivery: 'outForDeliveryAt',
        delivered: 'deliveredAt',
        cancelled: 'cancelledAt'
      };

      const key = timestampFieldMap[nextStatus];
      updateOrder(order.id, {
        status: nextStatus,
        statusTimestamps: key
          ? { ...order.statusTimestamps, [key]: new Date().toISOString() }
          : order.statusTimestamps,
        ...(nextStatus === 'ready_for_pickup' ? { readyForPickup: true } as any : {}),
        ...(nextStatus === 'delivered' ? { paymentStatus: 'SETTLED_TO_SELLER' } : {})
      });
      triggerToast(`Order status updated to ${nextStatus.toUpperCase()} successfully!`);

      // Notify Buyer
      addNotification({
        userId: order.buyerId,
        type: 'order',
        message: `Your Order #${order.id.slice(order.id.length - 6)} status has been updated to "${nextStatus.replace('_', ' ').toUpperCase()}"`,
        productId: order.items[0]?.productId,
        productTitle: order.items[0]?.title,
        senderName: 'shopconn logistics',
        senderPhoto: '',
        read: false
      });
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Save Seller note
  const handleSaveSellerNote = async (orderId: string) => {
    const text = sellerNotesInput[orderId];
    if (text === undefined) return;
    try {
      updateOrder(orderId, { sellerNotes: text });
      triggerToast('Seller private packing/customer notes saved in Firestore successfully!');
    } catch (err) {
      console.error('Error saving seller note:', err);
    }
  };

  const toggleFollow = async () => {
    if (!user || (user as any).isLocalGuest || !sellerId) return;
    try {
      if (isFollowing) {
        removeFollow(user.uid, sellerId);
        setIsFollowing(false);
        setFollowerCount(prev => prev - 1);
      } else {
        addFollow(user.uid, sellerId);
        setIsFollowing(true);
        setFollowerCount(prev => prev + 1);

        try {
          addNotification({
            userId: sellerId,
            type: 'follow',
            message: `${user.displayName || 'Someone'} started following your shop!`,
            senderName: user.displayName || 'Someone',
            senderPhoto: user.photoURL || '',
            read: false,
          });
        } catch (notifErr) {
          console.error("Error creating follow notification:", notifErr);
        }
      }
    } catch (error) {
      console.error('Error updating follow:', error);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto bg-canvas min-h-dvh pb-24 text-ink">
        <div className="relative">
          <div className="h-48 w-full bg-surface animate-pulse" />
          <button 
            onClick={() => navigate(-1)}
            className="absolute top-4 left-4 z-20 p-2.5 bg-scrim backdrop-blur rounded-xl text-scrim-fg hover:opacity-90 transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-card cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
        <header className="bg-surface px-5 pt-0 pb-6 rounded-b-[32px] shadow-lg border-b border-line relative -mt-8 z-10 mx-4 animate-pulse">
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-2xl bg-subtle -mt-10 mb-2 border-2 border-line-subtle ring-2 ring-line" />
            <div className="h-6 w-32 bg-subtle rounded-lg mt-2 mb-1" />
            <div className="h-4 w-24 bg-subtle rounded-lg" />
          </div>
        </header>
        <div className="p-5 flex justify-center mt-10">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-accent" />
        </div>
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="min-h-dvh bg-canvas text-ink p-6 pt-24 text-center">
        <p className="text-ink-muted mb-4">Seller not found</p>
        <button onClick={() => navigate(-1)} className="text-accent-text font-bold">Go Back</button>
      </div>
    );
  }

  const isSeller = seller.role === 'seller' || products.length > 0;

  if (!isSeller) {
    if (!isOwner) {
      return (
        <div className="min-h-dvh bg-canvas text-ink flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 bg-surface rounded-3xl border border-line flex items-center justify-center mb-6">
            <Store className="w-10 h-10 text-ink-muted" />
          </div>
          <h2 className="text-2xl font-black text-ink mb-2">Shop Not Setup</h2>
          <p className="text-ink-muted text-sm max-w-xs mx-auto leading-relaxed mb-6">
            This user is currently a buyer on shopconn and has not set up their shop page yet.
          </p>
          <button 
            onClick={() => navigate(-1)} 
            className="px-6 py-2.5 bg-surface hover:bg-subtle hover:text-ink text-ink-secondary font-bold border border-line rounded-xl text-xs uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
          >
            Go Back
          </button>
        </div>
      );
    }

    if (!readyToCreate) {
      return (
        <div className="max-w-md mx-auto min-h-dvh bg-canvas text-ink flex flex-col justify-center px-6 py-12">
          <div className="bg-surface border border-line-subtle rounded-3xl p-8 text-center relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-24 h-24 bg-accent-soft rounded-full blur-2xl" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent-soft rounded-full blur-2xl" />

            <div className="relative z-10">
              <div className="w-20 h-20 bg-accent-soft rounded-3xl flex items-center justify-center mx-auto mb-6 border border-accent-border">
                <Store className="w-10 h-10 text-accent-text " />
              </div>

              <h2 className="text-2xl font-black text-ink leading-tight">Ready to create a shop?</h2>
              <p className="text-sm text-ink-secondary leading-relaxed mt-3 mb-8">
                Create your shopconn shop page to start sharing and listing your handmade crafts, vintage items, or home goods. Set up a beautiful custom storefront in seconds!
              </p>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setReadyToCreate(true)}
                  className="w-full bg-accent hover:bg-accent-hover text-accent-fg py-4 rounded-2xl font-bold uppercase tracking-wider text-xs transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-95 shadow-lg shadow-accent cursor-pointer"
                >
                  Yes, Create My Shop
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="w-full bg-surface hover:bg-subtle text-ink-secondary font-bold py-4 rounded-2xl text-xs uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
                >
                  No, Stay as Buyer
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Interactive Shop Customization Form
    return (
      <div className="max-w-2xl mx-auto bg-canvas min-h-dvh pb-24 text-ink p-6">
        <div className="flex items-center gap-4 mb-8">
          <button 
            type="button"
            onClick={() => setReadyToCreate(false)}
            className="p-3.5 bg-surface hover:bg-subtle rounded-2xl text-ink-secondary hover:text-ink transition-[transform,background-color,border-color,color,opacity,box-shadow] border border-line cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-black text-ink tracking-tight">Create Your Shop Page</h2>
            <p className="text-xs text-ink-muted mt-0.5">Customize your digital storefront branding details</p>
          </div>
        </div>

        <form onSubmit={handleCreateShop} className="space-y-6">
          {/* Banner Selector Block */}
          <div>
            <label className="text-xs font-bold text-ink-secondary uppercase tracking-wider mb-2 block">Shop Banner</label>
            <div className="h-44 w-full bg-surface rounded-[24px] overflow-hidden relative border border-line-subtle flex items-center justify-center group/banner border-dashed">
              {shopBanner ? (
                <>
                  <img src={shopBanner} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-scrim flex items-center justify-center opacity-0 group-hover/banner:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => creationBannerInputRef.current?.click()}
                      className="p-3.5 bg-accent hover:bg-accent-hover transition-[transform,background-color,border-color,color,opacity,box-shadow] rounded-2xl text-accent-fg cursor-pointer active:scale-95 shadow-lg flex items-center justify-center"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  {uploadingBannerInCreation ? (
                    <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
                  ) : (
                    <>
                      <ImageIcon className="w-10 h-10 text-ink-muted mx-auto mb-2" />
                      <button
                        type="button"
                        onClick={() => creationBannerInputRef.current?.click()}
                        className="text-xs font-bold text-accent-text hover:text-accent-text cursor-pointer"
                      >
                        Upload Custom Banner
                      </button>
                      <p className="text-[10px] text-ink-muted mt-1">Recommended dimension limit: 1200x600px</p>
                    </>
                  )}
                </div>
              )}
              <input
                type="file"
                ref={creationBannerInputRef}
                onChange={handleBannerUploadInCreation}
                accept="image/*"
                className="hidden"
              />
            </div>
          </div>

          {/* Profile Logo and Shop Name Row */}
          <div className="flex flex-col sm:flex-row gap-6 items-center">
            <div className="relative group/logo">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-surface border border-line flex items-center justify-center text-ink-muted font-bold relative">
                {shopPhoto ? (
                  <img src={shopPhoto} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-ink-muted font-bold" />
                )}
                {uploadingPhotoInCreation && (
                  <div className="absolute inset-0 bg-scrim flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => creationPhotoInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 p-2 bg-accent hover:bg-accent-hover rounded-xl text-accent-fg shadow-lg active:scale-90 transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                type="file"
                ref={creationPhotoInputRef}
                onChange={handlePhotoUploadInCreation}
                accept="image/*"
                className="hidden"
              />
            </div>

            <div className="flex-1 w-full space-y-4">
              <div>
                <label className="text-xs font-bold text-ink-secondary uppercase tracking-wider mb-2 block">Shop Name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter shop name…"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full bg-surface border border-line rounded-2xl px-4 py-3.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-ink-secondary uppercase tracking-wider mb-2 block flex items-center justify-between">
                  <span>Shop Username (Instagram Handle)</span>
                  <span className="text-[10px] text-ink-muted lowercase normal-case">Letters, numbers, '.', '_' only</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted text-sm font-bold">@</span>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    placeholder="my_shop"
                    value={shopUsername}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
                      setShopUsername(val);
                      setUsernameError('');
                    }}
                    className="w-full bg-surface border border-line rounded-2xl pl-8 pr-4 py-3.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
                {usernameError && (
                  <p className="text-danger-text text-xs mt-1.5 font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> {usernameError}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Bio input */}
          <div>
            <label className="text-xs font-bold text-ink-secondary uppercase tracking-wider mb-2 block">Shop Bio</label>
            <textarea
              placeholder="Tell buyers your story. What makes your shop unique? Do you accept custom orders or commissions?"
              value={shopBio}
              onChange={(e) => setShopBio(e.target.value)}
              className="w-full bg-surface border border-line rounded-2xl px-4 py-3.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors min-h-[120px] resize-none placeholder:text-ink-muted"
            />
          </div>

          {/* Action button */}
          <button
            type="submit"
            disabled={creatingShop || uploadingPhotoInCreation || uploadingBannerInCreation || !shopName.trim()}
            className="w-full bg-cta hover:bg-cta-hover text-cta-fg py-4.5 rounded-2xl font-bold uppercase tracking-wider text-xs transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-lg mt-8"
          >
            {creatingShop ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-cta-fg" />
                <span>Setting up your storefront…</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Create Shop Page</span>
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-canvas min-h-dvh pb-24 text-ink">
      <div className="relative group/banner">
        <div className="h-48 w-full bg-surface overflow-hidden relative">
          {seller.bannerURL ? (
            <img src={seller.bannerURL} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-hero-from to-hero-to">
              <ImageIcon className="w-12 h-12 text-ink-muted" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/banner:opacity-100 transition-opacity" />
        </div>

        {isOwner && (
          <div className="absolute top-4 right-4 z-20">
            <button 
              onClick={openEditShopModal}
              className="p-2.5 bg-scrim backdrop-blur rounded-xl text-accent-fg hover:bg-accent transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-95 flex items-center justify-center shadow-2xl animate-fade-in"
              title="Edit Shop Page"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        )}

        <button 
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 z-20 p-2.5 bg-scrim backdrop-blur rounded-xl text-scrim-fg hover:opacity-90 transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-card cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      <header className="bg-surface px-5 pt-0 pb-6 rounded-3xl shadow-card border border-line-subtle relative -mt-8 z-10 mx-4">
        <div className="flex flex-col items-center">
          <div className="w-20 h-20 rounded-full overflow-hidden border-[3px] border-surface ring-2 ring-line-subtle -mt-10 mb-2 bg-subtle flex items-center justify-center shadow-card">
            {seller.photoURL ? (
              <img src={seller.photoURL} alt="" className="w-full h-full object-cover shadow-2xl" />
            ) : (
              <User className="w-10 h-10 text-ink-muted" />
            )}
          </div>
          <h2 className="text-2xl font-black text-ink text-center">{seller.displayName}</h2>
          {seller.username && (
            <p className="text-accent-text text-sm font-semibold mt-1 text-center bg-accent-soft px-3.5 py-1 rounded-full border border-accent-border select-all tracking-wide">
              @{seller.username}
            </p>
          )}
          <p className="text-ink-muted text-[10px] font-bold uppercase tracking-widest mt-2">Verified {isSeller ? 'seller' : seller.role}</p>
          
          <div className="w-full max-w-sm mt-3 relative group">
            {isEditingBio ? (
              <div className="flex flex-col gap-2">
                <textarea
                  autoFocus
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Tell your story…"
                  className="w-full bg-canvas border border-line rounded-2xl p-4 text-sm text-ink-secondary outline-none focus:ring-2 focus:ring-accent/25 min-h-[100px] resize-none"
                />
                <div className="flex gap-2 justify-end">
                  <button 
                    onClick={() => setIsEditingBio(false)}
                    className="p-2 text-ink-muted hover:text-ink transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={saveBio}
                    disabled={updatingBio}
                    className="bg-accent text-accent-fg px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {updatingBio ? 'Saving…' : 'Save Bio'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative">
                {seller.bio ? (
                  <p className="text-ink-secondary text-sm text-center leading-relaxed whitespace-pre-wrap">
                    {seller.bio}
                  </p>
                ) : isOwner ? (
                  <p className="text-ink-muted text-sm italic text-center">Add a bio to tell users about your shop...</p>
                ) : null}
                
                {isOwner && (
                  <button 
                    onClick={() => setIsEditingBio(true)}
                    className="absolute -right-8 top-0 p-2 text-ink-muted hover:text-accent-text opacity-0 group-hover:opacity-100 transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-6 mt-6">
            <div className="text-center">
              <p className="text-lg font-bold text-ink">{followerCount}</p>
              <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest">Followers</p>
            </div>
            <div className="text-center border-l border-line pl-6">
              <p className="text-lg font-bold text-ink">{products.length}</p>
              <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest">Products</p>
            </div>
            <div className="text-center border-l border-line pl-6 flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5 h-7">
                <span className="text-lg font-bold text-ink leading-none">
                  {averageRating !== null ? averageRating : 'N/A'}
                </span>
                {averageRating !== null && renderStars(averageRating, "w-3.5 h-3.5")}
              </div>
              <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest mt-0.5">
                Rating ({totalReviewsCount})
              </p>
            </div>
          </div>

          <div className="flex gap-3 mt-5 w-full max-w-xs justify-center">
            {isOwner ? (
              <button 
                onClick={() => navigate('/create')}
                className="flex-1 bg-accent text-accent-fg py-3 rounded-xl font-bold text-sm shadow-md shadow-accent hover:bg-accent-hover transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-95 flex items-center justify-center gap-2"
              >
                <PlusSquare className="w-5 h-5" />
                Add Product
              </button>
            ) : (
              <button 
                onClick={toggleFollow}
                className={cn(
                  "flex-1 py-3 rounded-xl font-bold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-95 flex items-center justify-center gap-2",
                  isFollowing 
                    ? "bg-subtle text-ink-secondary border border-line-strong" 
                    : "bg-accent text-accent-fg shadow-md shadow-accent hover:bg-accent-hover"
                )}
              >
                {isFollowing ? (
                  <>
                    <Check className="w-4.5 h-4.5" />
                    Following
                  </>
                ) : (
                  'Follow'
                )}
              </button>
            )}
            <button 
              onClick={() => triggerToast('Sorry we are working on it, it will come soon')}
              className="flex-1 bg-subtle text-ink py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-muted transition-colors"
            >
              <MessageSquare className="w-5 h-5" /> Message
            </button>
          </div>
        </div>
      </header>

      <div className="px-6 py-8 animate-fade-in">
        <div className="mb-6 border-b border-line pb-3 relative">
          <div className={cn("grid w-full", isOwner ? "grid-cols-3" : "grid-cols-2")}>
            <div className="flex justify-center">
              <button
                onClick={() => setActiveTab('products')}
                className={cn(
                  "pb-2 font-black text-xs tracking-wider uppercase transition-[transform,background-color,border-color,color,opacity,box-shadow] relative cursor-pointer",
                  activeTab === 'products' ? "text-accent-text" : "text-ink-muted hover:text-ink-secondary"
                )}
              >
                Products
                {activeTab === 'products' && (
                  <motion.div layoutId="profileActiveIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
                )}
              </button>
            </div>
            <div className="flex justify-center">
              <button
                onClick={() => setActiveTab('reviews')}
                className={cn(
                  "pb-2 font-black text-xs tracking-wider uppercase transition-[transform,background-color,border-color,color,opacity,box-shadow] relative cursor-pointer",
                  activeTab === 'reviews' ? "text-accent-text" : "text-ink-muted hover:text-ink-secondary"
                )}
              >
                Reviews
                {activeTab === 'reviews' && (
                  <motion.div layoutId="profileActiveIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
                )}
              </button>
            </div>
            {isOwner && (
              <div className="flex justify-center">
                <button
                  onClick={() => setActiveTab('sold')}
                  className={cn(
                    "pb-2 font-black text-xs tracking-wider uppercase transition-[transform,background-color,border-color,color,opacity,box-shadow] relative cursor-pointer",
                    activeTab === 'sold' ? "text-accent-text" : "text-ink-muted hover:text-ink-secondary"
                  )}
                >
                  Sold Items
                  {activeTab === 'sold' && (
                    <motion.div layoutId="profileActiveIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
                  )}
                </button>
              </div>
            )}
          </div>
          {activeTab === 'reviews' && !isOwner && user && (
            <div className="absolute right-0 top-0 h-full flex items-center pr-2">
              <button
                onClick={() => setIsAddingReview(true)}
                className="bg-accent-soft text-accent-text hover:bg-accent hover:text-accent-fg transition-[transform,background-color,border-color,color,opacity,box-shadow] font-bold text-xs py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95 cursor-pointer border border-accent-border"
              >
                <Pencil className="w-3 h-3" />
                Write Review
              </button>
            </div>
          )}
        </div>

        {activeTab === 'products' ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {products.map((product) => (
                <motion.div 
                  key={product.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={() => navigate(`/product/${product.id}`)}
                  className="bg-surface rounded-xl overflow-hidden border border-line group relative cursor-pointer hover:border-accent-border transition-colors"
                >
                  {/* Delete button overlay for authorized owner */}
                  {isOwner && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setProductToDelete(product.id);
                      }}
                      className="absolute top-2.5 right-2.5 z-10 p-2 rounded-xl bg-scrim hover:bg-danger text-scrim-fg shadow-md cursor-pointer active:scale-90 transition-[transform,background-color,border-color,color,opacity,box-shadow] opacity-0 group-hover:opacity-100 focus:opacity-100"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <div className="aspect-square bg-subtle overflow-hidden relative">
                    {product.type === 'reel' && product.videoUrl ? (
                      <video
                        src={product.videoUrl}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        muted
                        playsInline
                        loop
                        onMouseEnter={(e) => (e.target as HTMLVideoElement).play()}
                        onMouseLeave={(e) => {
                          const v = e.target as HTMLVideoElement;
                          v.pause();
                          v.currentTime = 0;
                        }}
                      />
                    ) : (
                      <img 
                        src={product.imageUrls?.[0]} 
                        alt="" 
                        className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <h4 className="font-bold text-ink text-sm truncate">{product.title}</h4>
                    <p className="text-accent-text font-bold text-sm mt-1 mb-2">{formatCurrency(product.price)}</p>
                    {!isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/product/${product.id}`);
                        }}
                        className="w-full mt-2 bg-cta hover:bg-cta-hover text-cta-fg py-2 rounded-full font-semibold text-xs transition-colors flex items-center justify-center cursor-pointer shadow-md"
                      >
                        Open
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {products.length === 0 && (
              <div className="text-center py-12">
                <p className="text-ink-muted italic">No products listed by this seller yet.</p>
              </div>
            )}
          </>
        ) : activeTab === 'reviews' ? (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="p-4 bg-surface border border-line-subtle rounded-2xl flex gap-3.5 animate-fade-in shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-subtle overflow-hidden shrink-0 border border-line flex items-center justify-center">
                  {r.userPhoto ? (
                    <img src={r.userPhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <User className="w-5 h-5 text-ink-muted" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-ink truncate">{r.userName || 'Anonymous Buyer'}</h4>
                    <span className="text-[10px] text-ink-muted shrink-0">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Just now'}
                    </span>
                  </div>
                  <div className="mt-1 mb-2">
                    {renderStars(r.rating, "w-3 h-3")}
                  </div>
                  <p className="text-ink-secondary text-sm leading-relaxed whitespace-pre-wrap break-words">{r.comment}</p>
                </div>
              </div>
            ))}

            {reviews.length === 0 && (
              <div className="text-center py-12 bg-surface border border-dashed border-line rounded-2xl p-6">
                <p className="text-ink-muted italic text-sm">No reviews yet for this shop.</p>
                {!isOwner && user && (
                  <button
                    onClick={() => setIsAddingReview(true)}
                    className="mt-4 bg-accent hover:bg-accent-hover text-accent-fg font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-95"
                  >
                    Be the first to leave a review!
                  </button>
                )}
              </div>
            )}
          </div>
        ) : activeTab === 'sold' ? (
          (() => {
            const sellerTotalOrders = soldOrders.length;
            const sellerRevenue = soldOrders.filter(s => s.status !== 'cancelled' && s.status !== 'refunded')
              .reduce((acc, s) => acc + (s.totalAmount || 0), 0);
            const sellerPendingCount = soldOrders.filter(s => s.status !== 'delivered' && s.status !== 'cancelled' && s.status !== 'refunded').length;
            const sellerDeliveredCount = soldOrders.filter(s => s.status === 'delivered').length;
            const sellerReturnCount = soldOrders.filter(s => s.status === 'returned' || s.status === 'disputed' || s.status === 'refunded').length;
            const sellerReturnRate = sellerTotalOrders > 0 ? Math.round((sellerReturnCount / sellerTotalOrders) * 100) : 0;

            const barChartSales = [
              { day: 'Mon', revenue: Math.round(sellerRevenue * 0.1) },
              { day: 'Tue', revenue: Math.round(sellerRevenue * 0.15) },
              { day: 'Wed', revenue: Math.round(sellerRevenue * 0.25) },
              { day: 'Thu', revenue: Math.round(sellerRevenue * 0.12) },
              { day: 'Fri', revenue: Math.round(sellerRevenue * 0.2) },
              { day: 'Sat', revenue: Math.round(sellerRevenue * 0.1) },
              { day: 'Sun', revenue: Math.round(sellerRevenue * 0.08) },
            ];

            return (
              <div className="space-y-6">
                {/* Analytics Summary banner blocks */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-canvas border border-line-subtle p-4.5 rounded-2xl text-left">
                    <span className="text-[9px] font-black uppercase text-ink-muted tracking-wider">Gross Income</span>
                    <p className="text-lg font-black text-accent-text truncate mt-1">{formatCurrency(sellerRevenue)}</p>
                  </div>
                  <div className="bg-canvas border border-line-subtle p-4.5 rounded-2xl text-left">
                    <span className="text-[9px] font-black uppercase text-ink-muted tracking-wider">Pending Orders</span>
                    <p className="text-lg font-black text-ink mt-1">{sellerPendingCount}</p>
                  </div>
                  <div className="bg-canvas border border-line-subtle p-4.5 rounded-2xl text-left">
                    <span className="text-[9px] font-black uppercase text-ink-muted tracking-wider">Dispatched count</span>
                    <p className="text-lg font-black text-ink mt-1">{sellerDeliveredCount}</p>
                  </div>
                  <div className="bg-canvas border border-line-subtle p-4.5 rounded-2xl text-left">
                    <span className="text-[9px] font-black uppercase text-ink-muted tracking-wider">Returns rate</span>
                    <p className="text-lg font-black text-warning mt-1">{sellerReturnRate}%</p>
                  </div>
                </div>



                {/* Incoming Sales List title */}
                <div className="pt-2 text-left">
                  <h3 className="text-sm font-black text-ink uppercase tracking-wider">Incoming Sales Orders ({soldOrders.length})</h3>
                  <p className="text-[10px] text-ink-muted">Pick, pack, and ship pending purchases from shopconn buyers</p>
                </div>

                {/* Sales List */}
                {soldOrders.length === 0 ? (
                  <div className="bg-canvas border border-line-subtle rounded-3xl p-10 text-center flex flex-col items-center justify-center">
                    <TrendingUp className="w-10 h-10 text-ink-muted mb-4" />
                    <h3 className="text-sm font-bold text-ink mb-1">No Sales Received</h3>
                    <p className="text-xs text-ink-muted max-w-[220px] leading-relaxed">No customers have purchased your listings yet. Try listing creative hand-made goods to trigger views!</p>
                  </div>
                ) : (
                  soldOrders.map((order) => {
                    const item = order.items?.[0];
                    if (!item) return null;
                    const showDetails = selectedOrderId === order.id;

                    return (
                      <div
                        key={order.id}
                        className="bg-canvas border border-line-subtle rounded-3xl p-5 text-left space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-line-subtle pb-3 text-xs">
                          <div>
                            <span className="text-[9px] font-black bg-accent-soft text-accent-text px-2.5 py-0.5 rounded-full border border-accent-border">
                              AWB: {order.trackingId || 'PENDING'}
                            </span>
                            <span className="text-[10px] text-ink-muted font-bold block mt-1 uppercase font-mono">{order.id.slice(0, 14)}</span>
                          </div>

                          {/* Status tag */}
                          <span className={cn(
                            "text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 border rounded-lg",
                            order.status === 'delivered' && "bg-success-soft text-success-text border-success-border",
                            ['pending', 'accepted', 'packed', 'ready_for_pickup', 'pickup_assigned', 'picked_up', 'out_for_delivery'].includes(order.status) && "bg-accent-soft text-accent-text border-accent-border",
                            order.status === 'cancelled' && "bg-danger-soft text-danger-text border-danger-border"
                          )}>
                            {order.status === 'ready_for_pickup' ? 'ready for pickup' : order.status.replace('_', ' ')}
                          </span>
                        </div>

                        {/* Info Block */}
                        <div className="flex gap-4">
                          <div className="w-14 h-14 bg-surface rounded-xl overflow-hidden border border-line-subtle flex-shrink-0">
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <ShoppingBag className="w-5 h-5 text-ink-muted" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-black text-ink hover:text-accent-text transition-colors truncate">{item.title}</h4>
                            <p className="text-[10px] text-ink-secondary mt-0.5 font-bold uppercase truncate">
                              Buyer: <span className="text-ink">{order.deliveryAddress?.fullName}</span>
                            </p>
                            <div className="flex items-baseline gap-2 mt-2">
                              <span className="text-xs font-black text-accent-text">{formatCurrency(order.totalAmount)}</span>
                              <span className="text-[9px] text-ink-muted font-bold uppercase">Incl taxes</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(showDetails ? null : order.id)}
                            className="w-full py-2.5 bg-surface border border-line rounded-xl text-center text-xs font-bold text-ink-secondary hover:text-ink transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                          >
                            <span>{showDetails ? 'Hide Customer & Note Details' : 'View Customer & Manage Action'}</span>
                            <ChevronRight className={cn("w-3.5 h-3.5 transform transition-transform text-ink-muted", showDetails && "rotate-90")} />
                          </button>
                        </div>

                        {/* Expandable Seller management details */}
                        <AnimatePresence>
                          {showDetails && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="border-t border-line-subtle pt-4 mt-2 space-y-4 text-left overflow-hidden"
                            >
                              {/* Packing specific instructions */}
                              <div className="p-3.5 bg-canvas border border-line-subtle rounded-2xl text-[11px] text-ink-secondary space-y-2">
                                <h5 className="font-extrabold uppercase tracking-widest text-[9px] text-ink-muted">Buyer Delivery details</h5>
                                <p className="font-bold text-ink text-xs">{order.deliveryAddress?.fullName}</p>
                                <p>{order.deliveryAddress?.street}</p>
                                <p className="text-[10px] text-ink-muted uppercase font-bold">{order.deliveryAddress?.city} • {order.deliveryAddress?.zipCode}</p>
                                <p className="font-mono text-[10px] mt-1 pt-1.5 border-t border-line-subtle">Phone: {order.deliveryAddress?.phone}</p>
                              </div>

                              {/* Packing Specifications Checklist */}
                              <div className="p-3.5 bg-canvas border border-line-subtle rounded-2xl text-[11px] text-ink-secondary space-y-2">
                                <h5 className="font-extrabold uppercase tracking-widest text-[9px] text-ink-muted">Pick variations checklist</h5>
                                <ul className="space-y-1.5 mt-1 font-semibold text-ink-secondary">
                                  <li className="flex items-center gap-2">
                                    <Check className="w-3.5 h-3.5 text-accent-text" />
                                    <span>{item.title} x {item.quantity || 1} units</span>
                                  </li>
                                  {item.size && (
                                    <li className="flex items-center gap-2">
                                      <Check className="w-3.5 h-3.5 text-accent-text" />
                                      <span>Selected Size Variation: <span className="text-ink font-extrabold">{item.size}</span></span>
                                    </li>
                                  )}
                                  {item.color && (
                                    <li className="flex items-center gap-2">
                                      <Check className="w-3.5 h-3.5 text-accent-text" />
                                      <span>Selected Color Variation: <span className="text-ink font-extrabold">{item.color}</span></span>
                                    </li>
                                  )}
                                  {item.weight && (
                                    <li className="flex items-center gap-2">
                                      <Check className="w-3.5 h-3.5 text-accent-text" />
                                      <span>Selected Weight Variation: <span className="text-ink font-extrabold">{item.weight}</span></span>
                                    </li>
                                  )}
                                </ul>
                              </div>

                              {/* Seller private Firestore Note field */}
                              <div className="space-y-2 border border-line-subtle bg-canvas p-3.5 rounded-2xl text-xs">
                                <label className="text-[10px] font-bold text-ink-muted uppercase tracking-widest pl-1 block">Seller Internals Notes (Firestore Sync)</label>
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    placeholder="Add custom notes…"
                                    value={sellerNotesInput[order.id] !== undefined ? sellerNotesInput[order.id] : (order.sellerNotes || '')}
                                    onChange={e => setSellerNotesInput({ ...sellerNotesInput, [order.id]: e.target.value })}
                                    className="flex-1 bg-surface border border-line rounded-xl px-3 py-2 text-xs text-ink placeholder:text-ink-muted font-medium focus:outline-none focus:border-accent"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveSellerNote(order.id)}
                                    className="px-3 bg-accent hover:bg-accent-hover text-accent-fg rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
                                  >
                                    Save
                                  </button>
                                </div>
                                {order.sellerNotes && (
                                  <p className="text-[10px] text-ink-muted italic pl-1">Saved Note: "{order.sellerNotes}"</p>
                                )}
                              </div>

                              {/* ACTION BUTTON STATUS TRANSITIONS */}
                              <div className="pt-2 border-t border-line-subtle space-y-2">
                                <h5 className="font-extrabold uppercase tracking-widest text-[9px] text-ink-muted pl-1">Update Status Trigger</h5>
                                
                                <div className="flex flex-wrap gap-2">
                                  {/* Workflow Actions */}
                                  {order.status === 'pending' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleSellerUpdateStatus(order, 'accepted')}
                                        className="px-4 py-2 bg-accent hover:bg-accent-hover text-accent-fg font-black text-[10px] uppercase tracking-wider rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95"
                                      >
                                        Accept Order
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSellerUpdateStatus(order, 'cancelled')}
                                        className="px-4 py-2 bg-canvas hover:bg-danger-soft text-danger-text font-extrabold text-[10px] border border-danger-border uppercase tracking-wider rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95"
                                      >
                                        Reject Order
                                      </button>
                                    </>
                                  )}

                                  {order.status === 'accepted' && (
                                    <button
                                      type="button"
                                      onClick={() => handleSellerUpdateStatus(order, 'packed')}
                                      className="px-4 py-2 bg-accent text-accent-fg font-black text-[10px] uppercase tracking-wider rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95"
                                    >
                                      Mark Packed
                                    </button>
                                  )}

                                  {order.status === 'packed' && (
                                    <div className="p-3 bg-canvas border border-line-subtle rounded-xl text-[11px] text-ink-muted font-semibold w-full">
                                       <div className="space-y-2 w-full">
                                         <p className="text-ink-secondary mb-1">📦 Order is packed!</p>
                                         <button
                                           type="button"
                                           onClick={() => handleSellerUpdateStatus(order, 'ready_for_pickup')}
                                           className="px-4 py-1.5 bg-accent hover:bg-accent-hover text-accent-fg font-black text-[10px] uppercase tracking-wider rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer inline-block active:scale-95"
                                         >
                                           Mark Ready for Pickup
                                         </button>
                                       </div>
                                     </div>
                                   )}

                                   {order.status === 'ready_for_pickup' && (
                                     <div className="p-3 bg-canvas border border-line-subtle rounded-xl text-[11px] text-ink-secondary font-semibold w-full font-sans">
                                       ⌛ Order packed & marked Ready for Pickup! Waiting for Carrier Partner allocation.
                                    </div>
                                  )}

                                  {order.status === 'pickup_assigned' && (
                                    <button
                                      type="button"
                                      onClick={() => handleSellerUpdateStatus(order, 'picked_up')}
                                      className="px-4 py-2 bg-accent text-accent-fg font-bold text-[10px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer active:scale-95"
                                    >
                                      Ready / Handover to Courier (Picked Up)
                                    </button>
                                  )}

                                  {order.status === 'picked_up' && (
                                    <button
                                      type="button"
                                      onClick={() => handleSellerUpdateStatus(order, 'out_for_delivery')}
                                      className="px-4 py-2 bg-accent text-accent-fg font-bold text-[10px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer active:scale-95"
                                    >
                                      Dispatch Carrier (Out for delivery)
                                    </button>
                                  )}

                                  {order.status === 'out_for_delivery' && (
                                    <button
                                      type="button"
                                      onClick={() => handleSellerUpdateStatus(order, 'delivered')}
                                      className="px-4 py-2 bg-success text-accent-fg font-black text-[10px] uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95"
                                    >
                                      <Check className="w-4 h-4" />
                                      <span>Mark Delivered</span>
                                    </button>
                                  )}

                                  {order.status === 'delivered' && (
                                    <div className="p-2.5 bg-success-soft border border-success-border rounded-xl text-[10px] text-success-text font-black tracking-wide uppercase flex items-center gap-1">
                                      <CheckCircle2 className="w-4 h-4" />
                                      <span>Completed Order & Funds Released</span>
                                    </div>
                                  )}

                                  {order.status === 'disputed' && (
                                    <div className="p-2.5 bg-warning-soft border border-warning-border rounded-xl text-[10px] text-warning font-extrabold uppercase flex items-center gap-1">
                                      <AlertCircle className="w-4 h-4" />
                                      <span>Disputed Claim logged — Wait Admin resolution</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })()
        ) : null}
      </div>

      {/* Add Review Dialog Modal */}
      <AnimatePresence>
        {isAddingReview && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md rounded-3xl bg-elevated border border-line p-6 shadow-modal relative"
            >
              <div className="flex items-center justify-between mb-5 border-b border-line-subtle pb-4">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-accent-text fill-accent" />
                  <h3 className="text-lg font-bold text-ink">Write a Review</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingReview(false)}
                  className="p-1.5 hover:bg-subtle rounded-lg text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddReview} className="space-y-5">
                <div>
                  <label className="text-[10px] font-black text-ink-secondary uppercase tracking-widest mb-2 block">
                    Your Rating
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((starValue) => (
                      <button
                        type="button"
                        key={starValue}
                        onClick={() => setNewReviewRating(starValue)}
                        className="p-1 cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          className={cn(
                            "w-8 h-8 transition-colors",
                            starValue <= newReviewRating 
                              ? "text-warning fill-warning" 
                              : "text-ink-muted fill-none"
                          )}
                        />
                      </button>
                    ))}
                    <span className="text-sm font-bold text-warning ml-2">
                      {newReviewRating}.0 / 5.0
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-ink-secondary uppercase tracking-widest mb-1.5 block">
                    Review Comment
                  </label>
                  <textarea
                    required
                    placeholder="Tell other buyers about your experience with this home seller…"
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors min-h-[110px] resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-4 border-t border-line-subtle">
                  <button
                    type="button"
                    onClick={() => setIsAddingReview(false)}
                    disabled={submittingReview}
                    className="flex-1 py-3 bg-subtle hover:bg-muted text-ink-secondary rounded-xl font-bold text-xs uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview || !newReviewComment.trim()}
                    className="flex-1 py-3 bg-accent hover:bg-accent-hover text-accent-fg rounded-xl font-bold text-xs uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-accent disabled:opacity-50"
                  >
                    {submittingReview ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Submitting…</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Submit Review</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Shop Modal */}
      <AnimatePresence>
        {isEditingShop && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-lg rounded-3xl bg-elevated border border-line p-6 shadow-modal relative my-8"
            >
              <div className="flex items-center justify-between mb-6 border-b border-line-subtle pb-4">
                <div className="flex items-center gap-2">
                  <Store className="w-5 h-5 text-accent-text" />
                  <h3 className="text-lg font-bold text-ink">Edit Shop Page</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingShop(false)}
                  className="p-1.5 hover:bg-subtle rounded-lg text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveShopEdit} className="space-y-5">
                {/* Banner Edit Region */}
                <div>
                  <label className="text-[10px] font-black text-ink-secondary uppercase tracking-widest mb-2 block">
                    Shop Banner
                  </label>
                  <div className="h-32 w-full bg-canvas rounded-xl overflow-hidden relative border border-line flex items-center justify-center group/editBanner">
                    {editShopBanner ? (
                      <>
                        <img src={editShopBanner} alt="Banner Preview" className="w-[100%] h-[100%] object-cover" />
                        <div className="absolute inset-0 bg-scrim opacity-0 group-hover/editBanner:opacity-100 transition-opacity flex items-center justify-center animate-fade-in">
                          <button
                            type="button"
                            onClick={() => editBannerInputRef.current?.click()}
                            className="p-2.5 bg-accent hover:bg-accent-hover transition-[transform,background-color,border-color,color,opacity,box-shadow] rounded-xl text-accent-fg cursor-pointer active:scale-95"
                          >
                            <Camera className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-3">
                        <ImageIcon className="w-8 h-8 text-ink-muted mx-auto mb-1" />
                        <button
                          type="button"
                          onClick={() => editBannerInputRef.current?.click()}
                          className="text-xs font-bold text-accent-text hover:text-accent-text"
                        >
                          Upload Banner
                        </button>
                      </div>
                    )}
                    {uploadingEditBanner && (
                      <div className="absolute inset-0 bg-scrim flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-accent-text" />
                      </div>
                    )}
                    <input
                      type="file"
                      ref={editBannerInputRef}
                      onChange={handleEditBannerUpload}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Profile Photo & Shop Name Row */}
                <div className="flex gap-4 items-center">
                  <div className="relative group/editPhoto shrink-0">
                    <div className="w-20 h-20 rounded-[24px] overflow-hidden bg-canvas border border-line flex items-center justify-center relative">
                      {editShopPhoto ? (
                        <img src={editShopPhoto} alt="Shop Profile" className="w-[100%] h-[100%] object-cover" />
                      ) : (
                        <User className="w-7 h-7 text-ink-muted" />
                      )}
                      {uploadingEditPhoto && (
                        <div className="absolute inset-0 bg-scrim flex items-center justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-accent-text" />
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => editPhotoInputRef.current?.click()}
                      className="absolute bottom-[-4px] right-[-4px] p-1.5 bg-accent hover:bg-accent-hover rounded-lg text-accent-fg shadow-md active:scale-90 transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="file"
                      ref={editPhotoInputRef}
                      onChange={handleEditPhotoUpload}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>

                  <div className="flex-1 space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-ink-secondary uppercase tracking-widest mb-1.5 block">
                        Shop Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="My beautiful shop name…"
                        value={editShopName}
                        onChange={(e) => setEditShopName(e.target.value)}
                        className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-ink-secondary uppercase tracking-widest mb-1.5 block flex items-center justify-between">
                        <span>Shop Username</span>
                        <span className="text-[9px] text-ink-muted lowercase normal-case">Letters, numbers, '.', '_' only</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted text-sm font-bold">@</span>
                        <input
                          type="text"
                          required
                          maxLength={30}
                          placeholder="my_shop"
                          value={editShopUsername}
                          onChange={(e) => {
                            const val = e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
                            setEditShopUsername(val);
                            setEditUsernameError('');
                          }}
                          className="w-full bg-canvas border border-line rounded-xl pl-7 pr-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                        />
                      </div>
                      {editUsernameError && (
                        <p className="text-danger-text text-xs mt-1.5 font-semibold flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5" /> {editUsernameError}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bio text block */}
                <div>
                  <label className="text-[10px] font-black text-ink-secondary uppercase tracking-widest mb-1.5 block">
                    Shop Bio
                  </label>
                  <textarea
                    placeholder="Tell buyers your story…"
                    value={editShopBio}
                    onChange={(e) => setEditShopBio(e.target.value)}
                    className="w-full bg-canvas border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-accent transition-colors min-h-[90px] resize-none"
                  />
                </div>

                {/* Dialog Control buttons */}
                <div className="flex gap-3 pt-4 border-t border-line-subtle">
                  <button
                    type="button"
                    onClick={() => setIsEditingShop(false)}
                    disabled={savingShopEdit}
                    className="flex-1 py-3 bg-subtle hover:bg-muted text-ink-secondary rounded-xl font-bold text-xs uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingShopEdit || uploadingEditPhoto || uploadingEditBanner || !editShopName.trim()}
                    className="flex-1 py-3 bg-accent hover:bg-accent-hover text-accent-fg rounded-xl font-bold text-xs uppercase tracking-wider transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-accent disabled:opacity-50"
                  >
                    {savingShopEdit ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving…</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {productToDelete && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-3xl bg-elevated border border-line p-6 shadow-modal relative"
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-danger-soft text-danger-text rounded-full flex items-center justify-center mx-auto mb-4 border border-danger-border">
                  <Trash2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-ink mb-2">Delete Product?</h3>
                <p className="text-xs text-ink-secondary leading-relaxed max-w-[240px] mx-auto mb-6">
                  Are you sure you want to delete this product listing? This action is permanent and cannot be undone.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  id="cancel-delete-product-btn"
                  onClick={() => setProductToDelete(null)}
                  disabled={isDeleting}
                  className="flex-1 py-3 bg-subtle hover:bg-muted text-ink-secondary rounded-xl font-bold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  id="confirm-delete-product-btn"
                  onClick={() => handleDeleteProduct(productToDelete)}
                  disabled={isDeleting}
                  className="flex-1 py-3 bg-danger hover:bg-danger-hover text-accent-fg rounded-xl font-bold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-card disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Deleting…
                    </>
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Alert overlay */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed top-16 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-elevated border border-line p-3.5 rounded-2xl shadow-modal z-50 flex items-center gap-3 text-xs text-ink font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 text-accent-text flex-shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SellerProfile;
