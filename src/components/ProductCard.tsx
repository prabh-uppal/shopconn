import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, ShoppingBag, Check, Star, Store } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { useCart } from '../lib/CartContext';
import { getWishlist, toggleWishlist } from '../lib/store';

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrls: string[];
  sellerId: string;
  category: string;
  inventoryCount: number;
  sellerName?: string;
  sellerPhoto?: string;
  type?: 'post' | 'reel';
  createdAt?: any;
}

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const { user, signIn } = useAuth();
  const { addToCart } = useCart();

  const [isSaved, setIsSaved] = useState(false);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!user || user.isLocalGuest) {
      setIsSaved(false);
      return;
    }
    setIsSaved(getWishlist(user.uid).includes(product.id));
  }, [user, product.id]);

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || user.isLocalGuest) {
      alert('Please sign in to save products.');
      return;
    }
    if (isTogglingSave) return;
    setIsTogglingSave(true);
    const saved = toggleWishlist(user.uid, product.id);
    setIsSaved(saved);
    setIsTogglingSave(false);
  };

  // Quick Add To Cart
  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.inventoryCount !== undefined && product.inventoryCount <= 0) return;

    addToCart(
      {
        productId: product.id,
        title: product.title,
        price: product.price,
        imageUrl:
          product.imageUrls?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
        sellerId: product.sellerId,
        sellerName: product.sellerName || 'Verified Creator',
      },
      1,
    );

    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
    }, 1800);
  };

  // Navigate to product detail
  const handleCardClick = () => {
    navigate(`/product/${product.id}`);
  };

  // Navigate to seller store
  const handleSellerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.sellerId) {
      navigate(`/seller/${product.sellerId}`, {
        state: {
          displayName: product.sellerName,
          photoURL: product.sellerPhoto,
        },
      });
    }
  };

  const isOutOfStock = product.inventoryCount !== undefined && product.inventoryCount <= 0;
  const isLowStock =
    !isOutOfStock && product.inventoryCount !== undefined && product.inventoryCount <= 3;
  const originalPrice = Math.round(product.price * 1.22);
  const primaryImage =
    product.imageUrls?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30';
  const secondaryImage = product.imageUrls?.[1];

  return (
    <div
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/80 hover:border-zinc-700/80 rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-black/50 select-none"
    >
      {/* Product Image Area */}
      <div className="relative aspect-[4/5] sm:aspect-square w-full overflow-hidden bg-zinc-950">
        {/* Primary Image */}
        <img
          src={primaryImage}
          alt={product.title}
          loading="lazy"
          className={cn(
            'w-full h-full object-cover transition-transform duration-500 group-hover:scale-105',
            secondaryImage && isHovered ? 'opacity-0' : 'opacity-100',
          )}
        />

        {/* Secondary Image for smooth hover preview */}
        {secondaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.title} alternate view`}
            loading="lazy"
            className={cn(
              'absolute inset-0 w-full h-full object-cover transition-opacity duration-500',
              isHovered ? 'opacity-100 scale-105' : 'opacity-0',
            )}
          />
        )}

        {/* Top Floating Controls */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10 pointer-events-none">
          {/* Status badge if low stock or out of stock */}
          <div>
            {isOutOfStock ? (
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase bg-red-950/80 text-red-400 border border-red-500/30 rounded-md backdrop-blur-md">
                Sold Out
              </span>
            ) : isLowStock ? (
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase bg-amber-950/80 text-amber-300 border border-amber-500/30 rounded-md backdrop-blur-md">
                Only {product.inventoryCount} Left
              </span>
            ) : (
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wide text-zinc-300 bg-black/60 border border-zinc-800/80 rounded-md backdrop-blur-md">
                {product.category || 'Featured'}
              </span>
            )}
          </div>

          {/* Save / Wishlist Button */}
          <button
            onClick={handleToggleWishlist}
            disabled={isTogglingSave}
            title={isSaved ? 'Saved' : 'Save item'}
            className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center transition-all pointer-events-auto backdrop-blur-md border shadow-md cursor-pointer',
              isSaved
                ? 'bg-purple-600/30 text-purple-400 border-purple-500/50'
                : 'bg-black/60 text-zinc-300 hover:text-white hover:bg-black/80 border-zinc-800/80',
            )}
          >
            <Bookmark
              className={cn('w-4 h-4 transition-transform', isSaved && 'fill-purple-400 scale-110')}
            />
          </button>
        </div>

        {/* Quick Add To Cart Hover Overlay on Desktop */}
        <div className="absolute inset-x-2.5 bottom-2.5 hidden sm:flex pointer-events-none transition-all duration-300 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 z-10">
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={cn(
              'w-full py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all pointer-events-auto cursor-pointer',
              isOutOfStock
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                : justAdded
                  ? 'bg-emerald-600 text-white shadow-emerald-950/50'
                  : 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-950/50 active:scale-95',
            )}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Added to Cart</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{isOutOfStock ? 'Out of Stock' : 'Quick Add'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Information Section */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div className="space-y-1.5">
          {/* Seller / Brand Info & Trust Marker */}
          <div className="flex items-center justify-between text-xs text-zinc-400 gap-1.5">
            <button
              onClick={handleSellerClick}
              className="flex items-center gap-1 hover:text-purple-400 transition-colors truncate max-w-[70%]"
              title={`View shop ${product.sellerName || 'Creator'}`}
            >
              <Store className="w-3 h-3 text-zinc-500 flex-shrink-0" />
              <span className="truncate font-medium">{product.sellerName || 'Direct Creator'}</span>
            </button>
            <div className="flex items-center gap-1 text-amber-400 font-semibold text-[11px] flex-shrink-0">
              <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" />
              <span>4.8</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-xs sm:text-sm text-zinc-100 group-hover:text-purple-300 transition-colors line-clamp-2 leading-snug">
            {product.title}
          </h3>
        </div>

        {/* Pricing & Stock Details */}
        <div className="pt-1.5 border-t border-zinc-800/60 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm sm:text-base font-extrabold text-white tracking-tight">
              {formatCurrency(product.price)}
            </span>
            {originalPrice > product.price && (
              <span className="text-[11px] text-zinc-500 line-through">
                {formatCurrency(originalPrice)}
              </span>
            )}
            <span className="text-[10px] font-bold text-emerald-400 hidden xs:inline">18% OFF</span>
          </div>

          {/* Mobile Quick Add icon */}
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={cn(
              'sm:hidden w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer flex-shrink-0 border',
              isOutOfStock
                ? 'bg-zinc-800 text-zinc-600 border-zinc-700'
                : justAdded
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                  : 'bg-purple-600 text-white hover:bg-purple-500 border-purple-500 shadow-sm',
            )}
            title="Add to cart"
          >
            {justAdded ? (
              <Check className="w-4 h-4 stroke-[3]" />
            ) : (
              <ShoppingBag className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
