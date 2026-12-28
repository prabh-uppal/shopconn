import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { useCart } from '../lib/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ShoppingBag,
  Share2,
  Package,
  User,
  Bookmark,
  Star,
  Loader2,
  Check,
  CheckCircle2,
  Trash2,
  Minus,
  Plus,
  Clapperboard,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { getProducts, getWishlist, toggleWishlist, deleteProduct, getProfile } from '../lib/store';

interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrls: string[];
  shopId?: string;
  sellerId: string;
  category: string;
  inventoryCount: number;
  sellerName?: string;
  sellerPhoto?: string;
  aspectRatio?: 'square' | 'portrait';
  type?: 'post' | 'reel';
  videoUrl?: string;
}

const ProductDetail: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { addToCart, setIsCartOpen } = useCart();

  const [customization, setCustomization] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [wasAdded, setWasAdded] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);
  const [showCartToast, setShowCartToast] = useState(false);
  const [togglingSave, setTogglingSave] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [sellerName, setSellerName] = useState('Anonymous Shop');
  const [sellerPhoto, setSellerPhoto] = useState('');
  const [sellerUsername, setSellerUsername] = useState('');

  useEffect(() => {
    if (!productId) return;
    const p = getProducts().find((item) => item.id === productId) as Product | undefined;
    setProduct(p || null);
    setLoading(false);
  }, [productId]);

  useEffect(() => {
    if (!product) return;
    setSellerName(product.sellerName || 'Anonymous Shop');
    setSellerPhoto(product.sellerPhoto || '');
    const sellerProfile = getProfile(product.sellerId);
    if (sellerProfile) {
      setSellerName(sellerProfile.displayName || product.sellerName || 'Anonymous Shop');
      setSellerPhoto(sellerProfile.photoURL || product.sellerPhoto || '');
      setSellerUsername(sellerProfile.username || '');
    }
  }, [product]);

  useEffect(() => {
    if (!productId || !user || user.isLocalGuest) {
      setIsSaved(false);
      return;
    }
    setIsSaved(getWishlist(user.uid).includes(productId));
  }, [productId, user]);

  const handleToggleSave = () => {
    if (!isAuthenticated || !user) {
      openAuthModal('Sign in to save items to your wishlist.');
      return;
    }
    if (!productId) return;
    setTogglingSave(true);
    const saved = toggleWishlist(user.uid, productId);
    setIsSaved(saved);
    setTogglingSave(false);
  };

  const handleDeleteProduct = () => {
    if (!user || !product) return;
    setIsDeleting(true);
    deleteProduct(product.id);
    setShowDeleteModal(false);
    navigate(`/seller/${user.uid}`);
    setIsDeleting(false);
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product?.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShowShareToast(true);
        setTimeout(() => setShowShareToast(false), 2400);
      }
    } catch {
      /* ignore share abort */
    }
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (currentImageIndex > 0) {
      const i = currentImageIndex - 1;
      setCurrentImageIndex(i);
      scrollContainerRef.current?.scrollTo({
        left: i * (scrollContainerRef.current?.clientWidth || 0),
        behavior: 'smooth',
      });
    }
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (product && currentImageIndex < (product.imageUrls?.length || 1) - 1) {
      const i = currentImageIndex + 1;
      setCurrentImageIndex(i);
      scrollContainerRef.current?.scrollTo({
        left: i * (scrollContainerRef.current?.clientWidth || 0),
        behavior: 'smooth',
      });
    }
  };

  const isOwner = !!(user && product && user.uid === product.sellerId);

  if (loading) {
    return (
      <div className="min-h-dvh bg-canvas flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-dvh bg-canvas text-ink p-6 pt-24 text-center">
        <p className="text-ink-muted mb-4">Product not found</p>
        <Link to="/" className="text-accent-text font-semibold hover:underline">
          Go back home
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row max-w-6xl mx-auto min-h-dvh bg-surface md:bg-canvas text-ink relative">
      {/* Mobile Back Button */}
      <div className="fixed left-4 top-[calc(1rem+env(safe-area-inset-top,0px))] z-50 md:hidden">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="w-10 h-10 bg-surface/90 backdrop-blur-md rounded-full flex items-center justify-center border border-line shadow-card cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 text-ink" />
        </button>
      </div>

      {/* Product Image Gallery */}
      <div className="md:w-[55%] lg:w-[60%] flex flex-col">
        <div className="relative w-full aspect-[4/5] md:aspect-auto md:h-dvh bg-subtle overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
            onScroll={(e) => {
              const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth);
              if (i !== currentImageIndex) setCurrentImageIndex(i);
            }}
          >
            {product.imageUrls?.map((url, i) => (
              <div
                key={i}
                className="w-full h-full snap-center snap-always flex-shrink-0 flex items-center justify-center bg-subtle p-0 md:p-10"
              >
                <img
                  src={url}
                  alt={`${product.title} - Image ${i + 1}`}
                  className="w-full h-full object-contain md:rounded-2xl"
                />
              </div>
            ))}
          </div>

          {product.imageUrls && product.imageUrls.length > 1 && (
            <>
              <button
                onClick={prevImage}
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/90 backdrop-blur-sm border border-line flex items-center justify-center text-ink hover:bg-surface shadow-card z-10 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={nextImage}
                aria-label="Next photo"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/90 backdrop-blur-sm border border-line flex items-center justify-center text-ink hover:bg-surface shadow-card z-10 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10 px-2.5 py-1.5 rounded-full bg-scrim">
                {product.imageUrls.map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'h-1.5 rounded-full transition-[transform,background-color,border-color,color,opacity,box-shadow]',
                      i === currentImageIndex ? 'w-4 bg-scrim-fg' : 'w-1.5 bg-scrim-fg/45',
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Product Details Column */}
      <div className="md:w-[45%] lg:w-[40%] pt-4 md:pt-0 md:sticky md:top-0 md:h-dvh flex flex-col bg-surface md:border-l border-line-subtle">
        <div className="p-5 sm:p-6 space-y-6 flex-1 overflow-y-auto overscroll-contain no-scrollbar pb-28 md:pb-6">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-accent-text">{product.category}</span>
                <h2 className="text-2xl font-extrabold text-ink leading-tight tracking-tight">
                  {product.title}
                </h2>
              </div>
              <button
                onClick={handleToggleSave}
                disabled={togglingSave}
                aria-label={isSaved ? 'Remove from saved' : 'Save item'}
                className={cn(
                  'w-11 h-11 rounded-full border transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center shrink-0 active:scale-90 cursor-pointer',
                  isSaved
                    ? 'bg-accent-soft border-accent-border text-accent-text'
                    : 'bg-subtle border-line-subtle text-ink-secondary hover:text-ink',
                )}
              >
                {togglingSave ? (
                  <Loader2 className="w-5 h-5 animate-spin text-accent-text" />
                ) : (
                  <Bookmark className={cn('w-5 h-5', isSaved && 'fill-current')} />
                )}
              </button>
            </div>

            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-3xl font-extrabold text-ink tracking-tight">
                {formatCurrency(product.price)}
              </span>
              <span className="text-ink-muted text-xs font-medium">Inclusive of all taxes</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {product.type === 'reel' && (
                <div className="text-xs text-accent-text bg-accent-soft border border-accent-border py-1.5 px-3 rounded-full flex items-center gap-1.5 font-semibold">
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>Video included</span>
                </div>
              )}
              {product.inventoryCount > 0 ? (
                <div className="text-xs text-success-text bg-success-soft border border-success-border py-1.5 px-3 rounded-full flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>In stock ({product.inventoryCount})</span>
                </div>
              ) : (
                <div className="text-xs text-danger-text bg-danger-soft border border-danger-border py-1.5 px-3 rounded-full font-semibold">
                  Out of stock
                </div>
              )}
            </div>
          </div>

          <AnimatePresence>
            {showShareToast && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="text-xs text-success-text bg-success-soft border border-success-border py-2.5 px-3.5 rounded-xl flex items-center gap-2 font-medium"
              >
                <Check className="w-4 h-4" />
                Link copied to clipboard
              </motion.div>
            )}
            {showCartToast && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="text-xs text-success-text bg-success-soft border border-success-border py-2.5 px-3.5 rounded-xl flex items-center gap-2 font-medium"
              >
                <CheckCircle2 className="w-4 h-4" />
                Added to bag
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleToggleSave}
              disabled={togglingSave}
              className={cn(
                'flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                isSaved
                  ? 'bg-accent-soft text-accent-text border-accent-border'
                  : 'bg-canvas border-line text-ink-secondary hover:text-ink hover:border-line-strong',
              )}
            >
              <Bookmark className={cn('w-4 h-4', isSaved && 'fill-current')} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              onClick={handleShare}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-canvas border border-line text-ink-secondary hover:text-ink hover:border-line-strong text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>

          <div className="space-y-2.5 bg-canvas border border-line-subtle rounded-2xl p-4">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-ink">Customization</h4>
              <span className="text-[10px] text-ink-muted bg-subtle px-2 py-0.5 rounded-full font-medium">
                Optional
              </span>
            </div>
            <textarea
              value={customization}
              onChange={(e) => setCustomization(e.target.value)}
              placeholder="Add size note, color preference, or gift message…"
              rows={2}
              className="w-full text-xs text-ink placeholder:text-ink-muted bg-surface border border-line focus:border-line-strong focus:ring-2 focus:ring-accent/15 rounded-xl p-3 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow] resize-none"
            />
          </div>

          {!isOwner && (
            <div className="flex items-center justify-between bg-canvas border border-line-subtle rounded-2xl p-4">
              <div>
                <h4 className="text-xs font-bold text-ink">Quantity</h4>
                <p className="text-[11px] text-ink-muted tabular-nums">
                  {product.inventoryCount > 0
                    ? `${product.inventoryCount} available`
                    : 'Currently unavailable'}
                </p>
              </div>
              <div className="flex items-center bg-surface border border-line rounded-full p-1 shrink-0">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1 || product.inventoryCount <= 0}
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="p-1.5 text-ink-secondary hover:text-ink disabled:opacity-30 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-ink tabular-nums">
                  {product.inventoryCount > 0 ? quantity : 0}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= product.inventoryCount || product.inventoryCount <= 0}
                  onClick={() => setQuantity((prev) => Math.min(product.inventoryCount || 99, prev + 1))}
                  className="p-1.5 text-ink-secondary hover:text-ink disabled:opacity-30 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Seller Card */}
          <Link
            to={`/seller/${product.sellerId}`}
            className="flex items-center justify-between p-3.5 bg-canvas rounded-2xl border border-line-subtle hover:border-line transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full overflow-hidden border border-line flex items-center justify-center bg-subtle shrink-0">
                {sellerPhoto ? (
                  <img src={sellerPhoto} alt={sellerName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-ink-muted" />
                )}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-ink truncate">{sellerName}</h4>
                <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-ink-muted">
                  {sellerUsername && (
                    <span className="text-accent-text font-medium truncate">@{sellerUsername}</span>
                  )}
                  <span className="inline-flex items-center gap-0.5 text-ink font-semibold">
                    <Star className="w-3 h-3 text-warning fill-warning" />
                    Top rated
                  </span>
                </div>
              </div>
            </div>
            <span className="bg-surface border border-line text-ink px-3 py-1.5 rounded-full text-xs font-semibold shrink-0">
              Visit shop
            </span>
          </Link>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              About this item
            </h3>
            {product.description ? (
              isExpanded ? (
                <div className="text-sm text-ink-secondary leading-relaxed">
                  <p className="whitespace-pre-wrap">{product.description}</p>
                  <button
                    onClick={() => setIsExpanded(false)}
                    className="text-xs text-accent-text font-semibold mt-1 cursor-pointer"
                  >
                    Show less
                  </button>
                </div>
              ) : (
                <p className="text-ink-secondary leading-relaxed text-sm">
                  <span>{product.description.split('\n')[0].substring(0, 120)}</span>
                  {product.description.length > 120 && (
                    <button
                      onClick={() => setIsExpanded(true)}
                      className="text-accent-text font-semibold ml-1 cursor-pointer"
                    >
                      ...more
                    </button>
                  )}
                </p>
              )
            ) : (
              <p className="text-ink-muted leading-relaxed text-sm italic">
                No description provided.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-canvas rounded-2xl border border-line-subtle">
              <Package className="w-4 h-4 text-accent-text mb-1.5" />
              <p className="text-[11px] font-medium text-ink-muted">Availability</p>
              <p className="text-sm font-bold text-ink mt-0.5 tabular-nums">
                {product.inventoryCount > 0 ? `${product.inventoryCount} in stock` : 'Out of stock'}
              </p>
            </div>
            <div className="p-3.5 bg-canvas rounded-2xl border border-line-subtle">
              <Star className="w-4 h-4 text-warning mb-1.5" />
              <p className="text-[11px] font-medium text-ink-muted">Authenticity</p>
              <p className="text-sm font-bold text-ink mt-0.5">Verified creator</p>
            </div>
          </div>
        </div>

        {/* Sticky CTA Footer */}
        <div className="fixed bottom-0 left-0 right-0 md:static p-4 bg-surface/95 backdrop-blur-md border-t border-line-subtle z-50 flex gap-2.5 shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] md:pb-4">
          {isOwner ? (
            <button
              onClick={() => setShowDeleteModal(true)}
              className="flex-1 py-3.5 bg-danger hover:bg-danger-hover text-accent-fg rounded-full font-semibold text-sm shadow-card transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete listing
            </button>
          ) : (
            <>
              <button
                onClick={handleToggleSave}
                disabled={togglingSave}
                aria-label={isSaved ? 'Saved' : 'Save item'}
                className={cn(
                  'w-12 h-12 rounded-full border transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center shrink-0 active:scale-95 cursor-pointer',
                  isSaved
                    ? 'bg-accent-soft text-accent-text border-accent-border'
                    : 'bg-surface border-line text-ink-secondary hover:text-ink',
                )}
              >
                {togglingSave ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Bookmark className={cn('w-5 h-5', isSaved && 'fill-current')} />
                )}
              </button>
              <button
                onClick={() => {
                  addToCart(
                    {
                      productId: product.id,
                      title: product.title,
                      price: product.price,
                      imageUrl: product.imageUrls?.[0] || '',
                      customization,
                      shopId: product.shopId,
                      sellerId: product.sellerId,
                      sellerName,
                    },
                    quantity,
                  );
                  setWasAdded(true);
                  setShowCartToast(true);
                  setTimeout(() => {
                    setShowCartToast(false);
                    setWasAdded(false);
                    setIsCartOpen(true);
                  }, 1100);
                }}
                className={cn(
                  'flex-1 py-3 text-sm font-semibold rounded-full transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-1.5 border cursor-pointer active:scale-[0.98]',
                  wasAdded
                    ? 'bg-success-soft text-success-text border-success-border'
                    : 'bg-surface border-cta text-ink hover:bg-subtle',
                )}
              >
                {wasAdded && <Check className="w-4 h-4" />}
                <span>{wasAdded ? 'Added' : 'Add to bag'}</span>
              </button>
              <button
                onClick={() => {
                  if (!user || user.isLocalGuest) {
                    openAuthModal('Sign in to complete your purchase.');
                    return;
                  }
                  localStorage.setItem(
                    `direct_checkout_${user.uid}`,
                    JSON.stringify({
                      productId: product.id,
                      title: product.title,
                      price: product.price,
                      imageUrl: product.imageUrls?.[0] || '',
                      quantity,
                      customization,
                      shopId: product.shopId,
                      sellerId: product.sellerId,
                      sellerName,
                    }),
                  );
                  navigate('/checkout');
                }}
                className="flex-1 py-3 bg-accent hover:bg-accent-hover text-accent-fg rounded-full font-semibold text-sm shadow-accent transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Buy now
              </button>
            </>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Delete product confirmation"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-3xl bg-elevated border border-line p-6 shadow-modal"
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-danger-soft text-danger-text rounded-full flex items-center justify-center mx-auto mb-4 border border-danger-border">
                  <Trash2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-ink mb-1.5">Delete product?</h3>
                <p className="text-xs text-ink-muted leading-relaxed max-w-[240px] mx-auto mb-6">
                  This action is permanent and cannot be undone.
                </p>
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 bg-subtle hover:bg-muted text-ink rounded-full font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteProduct}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 bg-danger hover:bg-danger-hover text-accent-fg rounded-full font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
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
    </div>
  );
};

export default ProductDetail;
