import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { useCart } from '../lib/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ShoppingBag, Share2, Package, User, Bookmark, Star, Loader2, Check, CheckCircle2, Trash2, Minus, Plus, Clapperboard, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { getProducts, getWishlist, toggleWishlist, deleteProduct, getProfile } from '../lib/store';

interface Product {
  id: string; title: string; description: string; price: number; imageUrls: string[];
  sellerId: string; category: string; inventoryCount: number; sellerName?: string;
  sellerPhoto?: string; aspectRatio?: 'square' | 'portrait'; type?: 'post' | 'reel'; videoUrl?: string;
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
    const p = getProducts().find(p => p.id === productId) as Product | undefined;
    setProduct(p || null);
    setLoading(false);
  }, [productId]);

  useEffect(() => {
    if (!product) return;
    setSellerName(product.sellerName || 'Anonymous Shop');
    setSellerPhoto(product.sellerPhoto || '');
    const profile = getProfile(product.sellerId);
    if (profile) {
      setSellerName(profile.displayName || product.sellerName || 'Anonymous Shop');
      setSellerPhoto(profile.photoURL || product.sellerPhoto || '');
      setSellerUsername(profile.username || '');
    }
  }, [product]);

  useEffect(() => {
    if (!productId || !user || user.isLocalGuest) { setIsSaved(false); return; }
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
      if (navigator.share) { await navigator.share({ title: product?.title, url }); }
      else { await navigator.clipboard.writeText(url); setShowShareToast(true); setTimeout(() => setShowShareToast(false), 2400); }
    } catch {}
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (currentImageIndex > 0) {
      const i = currentImageIndex - 1;
      setCurrentImageIndex(i);
      scrollContainerRef.current?.scrollTo({ left: i * (scrollContainerRef.current?.clientWidth || 0), behavior: 'smooth' });
    }
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (product && currentImageIndex < (product.imageUrls?.length || 1) - 1) {
      const i = currentImageIndex + 1;
      setCurrentImageIndex(i);
      scrollContainerRef.current?.scrollTo({ left: i * (scrollContainerRef.current?.clientWidth || 0), behavior: 'smooth' });
    }
  };

  const isOwner = !!(user && product && user.uid === product.sellerId);

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-500 border-t-transparent" /></div>;
  if (!product) return <div className="min-h-screen bg-black text-white p-6 pt-24 text-center"><p className="text-zinc-500 mb-4">Product not found</p><Link to="/" className="text-purple-400 font-bold hover:underline">Go back home</Link></div>;

  return (
    <div className="flex flex-col md:flex-row max-w-6xl mx-auto min-h-screen bg-black text-white relative">
      <div className="fixed top-4 left-4 z-50 md:hidden">
        <button onClick={() => navigate(-1)} className="w-10 h-10 bg-black/80 backdrop-blur-md rounded-full flex items-center justify-center border border-zinc-900/60 shadow-lg"><ArrowLeft className="w-5 h-5 text-white" /></button>
      </div>

      <div className="md:w-[55%] lg:w-[60%] flex flex-col md:border-r border-zinc-900">
        <div className="relative w-full aspect-[4/5] md:aspect-auto md:h-screen bg-zinc-950 overflow-hidden">
          <div ref={scrollContainerRef} className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
            onScroll={e => { const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (i !== currentImageIndex) setCurrentImageIndex(i); }}>
            {product.imageUrls?.map((url, i) => (
              <div key={i} className="w-full h-full snap-center snap-always flex-shrink-0 flex items-center justify-center bg-zinc-950 p-0 md:p-12">
                <img src={url} alt={`${product.title} - Image ${i + 1}`} className="w-full h-full object-contain md:rounded-2xl" />
              </div>
            ))}
          </div>
          {product.imageUrls && product.imageUrls.length > 1 && (
            <>
              <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/70 hover:text-white z-10"><ChevronLeft className="w-5 h-5" /></button>
              <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/70 hover:text-white z-10"><ChevronRight className="w-5 h-5" /></button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                {product.imageUrls.map((_, i) => <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentImageIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/40'}`} />)}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="md:w-[45%] lg:w-[40%] pt-6 md:pt-0 md:sticky md:top-0 md:h-screen flex flex-col">
        <div className="p-6 space-y-8 flex-1 overflow-y-auto no-scrollbar pb-32 md:pb-8">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-black text-purple-400 uppercase tracking-widest">{product.category}</span>
                <h2 className="text-2xl font-black text-white leading-tight">{product.title}</h2>
              </div>
              <div className="flex flex-col items-center gap-1">
                <button onClick={handleToggleSave} disabled={togglingSave} className={`p-3 rounded-2xl border transition-all flex items-center justify-center min-w-[50px] min-h-[50px] active:scale-90 cursor-pointer ${isSaved ? "bg-purple-600/20 border-purple-500/50 text-purple-400" : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"}`}>
                  {togglingSave ? <Loader2 className="w-6 h-6 animate-spin text-purple-500" /> : <Bookmark className={`w-6 h-6 ${isSaved ? "fill-current" : ""}`} />}
                </button>
                <span className="text-[10px] font-black uppercase text-zinc-400">{isSaved ? 'Saved' : 'Save'}</span>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white">{formatCurrency(product.price)}</span>
              <span className="text-zinc-500 text-xs font-bold uppercase">Incl. taxes</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {product.type === 'reel' && <div className="text-xs text-purple-500 bg-purple-500/10 border border-purple-500/20 py-2.5 px-4 rounded-2xl flex items-center gap-2"><Clapperboard className="w-4 h-4" /><span className="font-bold">Video Included</span></div>}
              {product.inventoryCount > 0 && <div className="text-xs text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 py-2.5 px-4 rounded-2xl flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /><span className="font-bold">In Stock</span></div>}
            </div>
          </div>

          <AnimatePresence>
            {showShareToast && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-xs text-purple-500 bg-purple-500/10 border border-purple-500/20 py-2.5 px-4 rounded-2xl flex items-center gap-2"><Check className="w-4 h-4" />Link copied!</motion.div>}
            {showCartToast && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-xs text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 py-2.5 px-4 rounded-2xl flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" />Added to Cart!</motion.div>}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-3 bg-zinc-900/15 border border-zinc-900 rounded-[28px] p-2.5">
            <button onClick={handleToggleSave} disabled={togglingSave} className={`flex items-center justify-center gap-2 py-3.5 rounded-2xl transition-all cursor-pointer ${isSaved ? "bg-purple-600/20 text-purple-300 border border-purple-500/30" : "hover:bg-zinc-900 text-zinc-400 hover:text-white"}`}>
              <Bookmark className={`w-5 h-5 ${isSaved ? "fill-current" : ""}`} /><span className="text-xs font-black uppercase tracking-wider">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button onClick={handleShare} className="flex items-center justify-center gap-2 py-3.5 rounded-2xl hover:bg-zinc-900 text-zinc-400 hover:text-white transition-all cursor-pointer">
              <Share2 className="w-5 h-5" /><span className="text-xs font-black uppercase tracking-wider">Share</span>
            </button>
          </div>

          <div className="space-y-4 bg-zinc-950 border border-zinc-900 rounded-[28px] p-5 text-left">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500">Customization</h4>
              <span className="text-[9px] text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded-full uppercase font-black">Optional</span>
            </div>
            <textarea value={customization} onChange={e => setCustomization(e.target.value)} placeholder="Type your preferences here..." rows={3} className="w-full text-xs font-medium text-white placeholder-zinc-600 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 focus:border-purple-500 rounded-2xl p-4 focus:ring-1 focus:ring-purple-500 outline-none transition-all resize-none" />
          </div>

          {!isOwner && (
            <div className="space-y-4 bg-zinc-950 border border-zinc-900 rounded-[28px] p-5 text-left">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500">Order Quantity</h4>
                {product.inventoryCount > 0
                  ? <span className="text-[9px] text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase font-black">In Stock: {product.inventoryCount}</span>
                  : <span className="text-[9px] text-red-500 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full uppercase font-black">Out of Stock</span>}
              </div>
              <div className="flex items-center justify-between bg-zinc-900/60 p-3 rounded-2xl border border-zinc-800">
                <span className="text-xs text-zinc-400 font-medium">Select quantity</span>
                <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl p-1 shrink-0">
                  <button type="button" disabled={quantity <= 1 || product.inventoryCount <= 0} onClick={() => setQuantity(prev => Math.max(1, prev - 1))} className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"><Minus className="w-4 h-4" /></button>
                  <span className="w-12 text-center text-sm font-black text-white font-mono">{product.inventoryCount > 0 ? quantity : 0}</span>
                  <button type="button" disabled={quantity >= product.inventoryCount || product.inventoryCount <= 0} onClick={() => setQuantity(prev => Math.min(product.inventoryCount || 99, prev + 1))} className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"><Plus className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          )}

          <Link to={`/seller/${product.sellerId}`} className="flex items-center justify-between p-4 bg-zinc-900/50 rounded-3xl border border-zinc-900 hover:bg-zinc-900 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-zinc-800 flex items-center justify-center bg-zinc-900">
                {sellerPhoto ? <img src={sellerPhoto} alt="" className="w-full h-full object-cover" /> : <User className="w-full h-full p-2 text-zinc-600 bg-zinc-800" />}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5 flex-wrap">
                  <span>{sellerName}</span>
                  {sellerUsername && <span className="text-[11px] text-purple-400 font-medium">@{sellerUsername}</span>}
                </h4>
                <div className="flex items-center gap-1 mt-0.5"><Star className="w-3 h-3 text-yellow-500 fill-yellow-500" /><span className="text-[10px] font-bold text-zinc-500 lowercase">Top Rated Seller</span></div>
              </div>
            </div>
            <div className="bg-purple-600/10 text-purple-400 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider">Visit Shop</div>
          </Link>

          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500">About Product</h3>
            {product.description ? (
              isExpanded ? (
                <div className="text-sm text-zinc-300 leading-relaxed">
                  <p className="whitespace-pre-wrap">{product.description}</p>
                  <button onClick={() => setIsExpanded(false)} className="text-xs text-purple-400 hover:text-purple-300 font-bold mt-1">Less</button>
                </div>
              ) : (
                <p className="text-zinc-300 leading-relaxed text-sm">
                  <span>{product.description.split('\n')[0].substring(0, 40)}</span>
                  <button onClick={() => setIsExpanded(true)} className="text-purple-400 hover:text-purple-300 font-bold ml-1">...more</button>
                </p>
              )
            ) : <p className="text-zinc-500 leading-relaxed text-sm italic">No description provided.</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-zinc-900 rounded-3xl border border-zinc-800"><Package className="w-5 h-5 text-purple-400 mb-2" /><p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Stock Status</p><p className="text-sm font-black text-white mt-1">{product.inventoryCount > 0 ? `${product.inventoryCount} Available` : 'Out of Stock'}</p></div>
            <div className="p-4 bg-zinc-900 rounded-3xl border border-zinc-800"><Star className="w-5 h-5 text-yellow-500 mb-2" /><p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Quality</p><p className="text-sm font-black text-white mt-1">Authentic</p></div>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 md:static p-4 z-50 flex gap-3.5 shrink-0 pointer-events-none pb-6 md:pb-4">
          {isOwner ? (
            <button onClick={() => setShowDeleteModal(true)} className="pointer-events-auto flex-1 py-4 bg-red-600 hover:bg-red-700 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-2xl transition-all flex items-center justify-center gap-3 cursor-pointer">
              <Trash2 className="w-5 h-5" />Delete Listing
            </button>
          ) : (
            <>
              <button onClick={handleToggleSave} disabled={togglingSave} className={cn("pointer-events-auto p-4 rounded-[2rem] border transition-all flex items-center justify-center min-w-[56px] min-h-[56px] active:scale-95 shadow-lg", isSaved ? "bg-white text-black border-zinc-200" : "bg-zinc-900 border-zinc-800 text-zinc-400")}>
                {togglingSave ? <Loader2 className="w-5 h-5 animate-spin" /> : <Bookmark className={cn("w-5 h-5", isSaved && "fill-current")} />}
              </button>
              <button
                onClick={() => {
                  addToCart({ productId: product.id, title: product.title, price: product.price, imageUrl: product.imageUrls?.[0] || '', customization, sellerId: product.sellerId, sellerName }, quantity);
                  setWasAdded(true); setShowCartToast(true);
                  setTimeout(() => { setShowCartToast(false); setWasAdded(false); setIsCartOpen(true); }, 1200);
                }}
                className={cn("pointer-events-auto flex-1 py-4 text-xs font-extrabold uppercase tracking-widest rounded-[2rem] transition-all flex items-center justify-center gap-2 border cursor-pointer", wasAdded ? "bg-purple-500/10 text-purple-500 border-purple-500/30" : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white")}
              >
                <Check className={cn("w-4 h-4", wasAdded ? "scale-100" : "scale-0 hidden")} />
                <span>{wasAdded ? 'Added to Cart' : 'Add to Cart'}</span>
              </button>
              <button
                onClick={() => {
                  if (!user || user.isLocalGuest) { alert('Please sign in to purchase!'); return; }
                  localStorage.setItem(`direct_checkout_${user.uid}`, JSON.stringify({ productId: product.id, title: product.title, price: product.price, imageUrl: product.imageUrls?.[0] || '', quantity, customization, sellerId: product.sellerId, sellerName }));
                  navigate('/checkout');
                }}
                className="pointer-events-auto flex-1 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-xl transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 animate-bounce" />Buy Now
              </button>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-zinc-950/85 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-sm rounded-[24px] border border-zinc-800 p-6 shadow-2xl" style={{ backgroundColor: "rgba(24, 24, 27, 0.98)" }}>
              <div className="text-center">
                <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20"><Trash2 className="w-6 h-6" /></div>
                <h3 className="text-lg font-bold text-white mb-2">Delete Product?</h3>
                <p className="text-xs text-zinc-400 leading-relaxed max-w-[240px] mx-auto mb-6">This action is permanent and cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowDeleteModal(false)} disabled={isDeleting} className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-bold text-sm transition-all cursor-pointer disabled:opacity-50">Cancel</button>
                <button onClick={handleDeleteProduct} disabled={isDeleting} className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50">
                  {isDeleting ? <><Loader2 className="w-4 h-4 animate-spin" />Deleting...</> : 'Delete'}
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
