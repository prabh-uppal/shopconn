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
  shopId?: string;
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
  const { user, isAuthenticated, openAuthModal } = useAuth();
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
    if (!isAuthenticated || !user || user.isLocalGuest) {
      openAuthModal('Sign in to save items to your wishlist.');
      return;
    }
    if (isTogglingSave) return;
    setIsTogglingSave(true);
    const saved = toggleWishlist(user.uid, product.id);
    setIsSaved(saved);
    setIsTogglingSave(false);
  };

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
        shopId: product.shopId,
        sellerId: product.sellerId,
        sellerName: product.sellerName || 'Verified Creator',
      },
      1,
    );

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  const handleCardClick = () => navigate(`/product/${product.id}`);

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
    <article
      role="link"
      tabIndex={0}
      aria-label={`${product.title}, ${formatCurrency(product.price)}`}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleCardClick();
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group bg-surface border border-line-subtle hover:border-line rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-200 shadow-card shadow-card-hover select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      {/* Product Photo Area */}
      <div className="relative aspect-[4/5] sm:aspect-square w-full overflow-hidden bg-subtle">
        <img
          src={primaryImage}
          alt={product.title}
          loading="lazy"
          className={cn(
            'w-full h-full object-cover transition-transform duration-500 group-hover:scale-105',
            secondaryImage && isHovered ? 'opacity-0' : 'opacity-100',
          )}
        />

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
          <div>
            {isOutOfStock ? (
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase bg-danger text-accent-fg rounded-md shadow-sm">
                Sold out
              </span>
            ) : isLowStock ? (
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase bg-warning text-accent-fg rounded-md shadow-sm">
                Only {product.inventoryCount} left
              </span>
            ) : (
              <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wide text-scrim-fg bg-scrim rounded-md backdrop-blur-md">
                {product.category || 'Featured'}
              </span>
            )}
          </div>

          <button
            onClick={handleToggleWishlist}
            disabled={isTogglingSave}
            title={isSaved ? 'Saved' : 'Save item'}
            aria-label={isSaved ? 'Remove from saved items' : 'Save item'}
            className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center transition-[transform,background-color,border-color,color,opacity,box-shadow] pointer-events-auto shadow-md cursor-pointer active:scale-90',
              isSaved
                ? 'bg-accent text-accent-fg'
                : 'bg-surface/90 text-ink hover:bg-surface backdrop-blur-md',
            )}
          >
            <Bookmark
              className={cn('w-4 h-4 transition-transform', isSaved && 'fill-current scale-105')}
            />
          </button>
        </div>

        {/* Desktop Quick Add Hover Overlay */}
        <div className="absolute inset-x-2.5 bottom-2.5 hidden sm:flex pointer-events-none transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-200 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 z-10">
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={cn(
              'w-full py-2.5 px-3 rounded-full font-semibold text-xs flex items-center justify-center gap-1.5 shadow-lg transition-[transform,background-color,border-color,color,opacity,box-shadow] pointer-events-auto cursor-pointer active:scale-[0.98]',
              isOutOfStock
                ? 'bg-muted text-ink-muted cursor-not-allowed'
                : justAdded
                  ? 'bg-success text-accent-fg'
                  : 'bg-cta hover:bg-cta-hover text-cta-fg',
            )}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                <span>Added to bag</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{isOutOfStock ? 'Out of stock' : 'Quick add'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-ink-muted gap-1.5">
            <button
              onClick={handleSellerClick}
              className="flex items-center gap-1 hover:text-accent-text transition-colors truncate max-w-[70%] cursor-pointer"
              title={`View shop ${product.sellerName || 'Creator'}`}
            >
              <Store className="w-3 h-3 shrink-0" />
              <span className="truncate font-medium">{product.sellerName || 'Direct Creator'}</span>
            </button>
            <div className="flex items-center gap-0.5 text-ink font-semibold text-[11px] flex-shrink-0 tabular-nums">
              <Star className="w-3 h-3 fill-warning text-warning" />
              <span>4.8</span>
            </div>
          </div>

          <h3 className="font-semibold text-xs sm:text-sm text-ink group-hover:text-accent-text transition-colors line-clamp-2 leading-snug">
            {product.title}
          </h3>
        </div>

        <div className="pt-2 border-t border-line-subtle flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 flex-wrap tabular-nums">
            <span className="text-sm sm:text-[15px] font-extrabold text-ink tracking-tight">
              {formatCurrency(product.price)}
            </span>
            {originalPrice > product.price && (
              <span className="text-[11px] text-ink-muted line-through">
                {formatCurrency(originalPrice)}
              </span>
            )}
            <span className="text-[10px] font-bold text-accent-text hidden xs:inline">18% off</span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            aria-label={isOutOfStock ? 'Out of stock' : 'Add to bag'}
            className={cn(
              'sm:hidden w-8 h-8 rounded-full flex items-center justify-center transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer flex-shrink-0 active:scale-90',
              isOutOfStock
                ? 'bg-muted text-ink-muted'
                : justAdded
                  ? 'bg-success text-accent-fg shadow-sm'
                  : 'bg-cta text-cta-fg hover:bg-cta-hover shadow-sm',
            )}
            title="Add to bag"
          >
            {justAdded ? (
              <Check className="w-4 h-4 stroke-[2.6]" />
            ) : (
              <ShoppingBag className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
