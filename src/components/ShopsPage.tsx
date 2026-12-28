import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import {
  addFollow,
  removeFollow,
  getFollows,
  getProducts,
  getProfiles,
  getReviews,
  addNotification,
} from '../lib/store';
import {
  Store,
  Search,
  Star,
  ArrowUpDown,
  UserPlus,
  UserCheck,
  ArrowRight,
  Package,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';

interface EnrichedShop {
  id: string;
  name: string;
  username: string;
  photoURL: string;
  bannerURL: string;
  bio: string;
  category: string;
  productCount: number;
  inStockCount: number;
  previewImages: string[];
  followerCount: number;
  isFollowing: boolean;
  averageRating: number | null;
  reviewCount: number;
}

type ShopSort = 'products' | 'rating' | 'followers' | 'name';

const VALID_SHOP_SORTS = new Set<ShopSort>(['products', 'rating', 'followers', 'name']);

const ShopsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const searchQuery = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('category') || 'All';
  const rawSort = searchParams.get('sort') as ShopSort | null;
  const sortBy: ShopSort = rawSort && VALID_SHOP_SORTS.has(rawSort) ? rawSort : 'products';

  const updateShopParams = (updates: Record<string, string | null>) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(updates)) {
          if (!v) next.delete(k);
          else next.set(k, v);
        }
        return next;
      },
      { replace: true },
    );
  };
  const setSearchQuery = (q: string) => updateShopParams({ q: q || null });
  const setSelectedCategory = (cat: string) =>
    updateShopParams({ category: cat === 'All' ? null : cat });
  const setSortBy = (sort: ShopSort) =>
    updateShopParams({ sort: sort === 'products' ? null : sort });

  const [togglingFollowId, setTogglingFollowId] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const openShops = useMemo<EnrichedShop[]>(() => {
    const profiles = getProfiles().filter((p) => p.role === 'seller' && !p.vacationMode);
    const products = getProducts();
    const follows = getFollows();
    const reviews = getReviews();
    const currentUid = user && !user.isLocalGuest ? user.uid : null;

    return profiles.map((s) => {
      const shopProducts = products.filter(
        (p) => p.sellerId === s.uid && (!p.type || p.type === 'post'),
      );
      const previewImages: string[] = [];
      let inStockCount = 0;
      shopProducts.forEach((p) => {
        if ((p.inventoryCount ?? 1) > 0) inStockCount++;
        if (p.imageUrls?.[0] && previewImages.length < 3) previewImages.push(p.imageUrls[0]);
      });
      const followerCount = follows.filter((f) => f.followingId === s.uid).length;
      const isFollowing = currentUid
        ? follows.some((f) => f.followerId === currentUid && f.followingId === s.uid)
        : false;
      const shopReviews = reviews.filter((r) => r.sellerId === s.uid);
      const avgRating =
        shopReviews.length > 0
          ? parseFloat(
              (shopReviews.reduce((a, r) => a + r.rating, 0) / shopReviews.length).toFixed(1),
            )
          : null;

      return {
        id: s.uid,
        name: s.displayName || 'Independent Shop',
        username: s.username || '',
        photoURL: s.photoURL || '',
        bannerURL: s.bannerURL || '',
        bio: s.bio || '',
        category: s.shopCategory || 'General Store',
        productCount: shopProducts.length,
        inStockCount,
        previewImages,
        followerCount,
        isFollowing,
        averageRating: avgRating,
        reviewCount: shopReviews.length,
      };
    });
  }, [tick, user]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    openShops.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return Array.from(set);
  }, [openShops]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = openShops.filter((shop) => {
      if (
        selectedCategory !== 'All' &&
        shop.category.toLowerCase() !== selectedCategory.toLowerCase()
      )
        return false;
      if (q)
        return (
          shop.name.toLowerCase().includes(q) ||
          shop.username.toLowerCase().includes(q) ||
          shop.bio.toLowerCase().includes(q) ||
          shop.category.toLowerCase().includes(q)
        );
      return true;
    });
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'rating':
          return (b.averageRating ?? -1) - (a.averageRating ?? -1);
        case 'followers':
          return b.followerCount - a.followerCount;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return b.productCount - a.productCount;
      }
    });
    return filtered;
  }, [openShops, searchQuery, selectedCategory, sortBy]);

  const handleToggleFollow = async (e: React.MouseEvent, shop: EnrichedShop) => {
    e.stopPropagation();
    if (!isAuthenticated || !user) {
      openAuthModal('Sign in to follow shops and get updates on new drops.');
      return;
    }
    if (user.uid === shop.id || togglingFollowId === shop.id) return;
    setTogglingFollowId(shop.id);
    if (shop.isFollowing) {
      removeFollow(user.uid, shop.id);
    } else {
      addFollow(user.uid, shop.id);
      addNotification({
        userId: shop.id,
        type: 'follow',
        message: `${user.displayName || 'Someone'} started following your shop.`,
        senderName: user.displayName || 'Someone',
        senderPhoto: user.photoURL || '',
        read: false,
      });
    }
    setTick((t) => t + 1);
    setTogglingFollowId(null);
  };

  const hasActiveFilters =
    selectedCategory !== 'All' || searchQuery.trim().length > 0 || sortBy !== 'products';
  const resetFilters = () => {
    updateShopParams({ category: null, q: null, sort: null });
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line-subtle">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text">
            <Store className="w-4 h-4" />
            <span>Creator storefronts</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Open Shops
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Browse independent boutiques and verified creators on SHOPCONN.
          </p>
        </div>
        <button
          onClick={() => navigate(user && !user.isLocalGuest ? `/seller/${user.uid}` : '/profile')}
          className="self-start sm:self-auto w-fit inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-card whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
        >
          <Store className="w-4 h-4" />
          <span>Open your shop</span>
        </button>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shops by name, @username…"
              className="w-full pl-10 pr-9 py-2.5 bg-surface text-ink rounded-full border border-line focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none text-xs sm:text-sm placeholder:text-ink-muted transition-[transform,background-color,border-color,color,opacity,box-shadow]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
            <span className="text-ink-muted font-medium tabular-nums">
              <strong className="text-ink font-bold">{filteredShops.length}</strong>{' '}
              {filteredShops.length === 1 ? 'shop' : 'shops'}
            </span>
            <div className="flex items-center gap-1.5 bg-surface border border-line rounded-full px-3 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-ink-muted" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ShopSort)}
                aria-label="Sort shops"
                className="bg-transparent text-xs text-ink font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer pr-1"
              >
                <option value="products">Most products</option>
                <option value="rating">Top rated</option>
                <option value="followers">Most followed</option>
                <option value="name">A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {categories.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-4 py-2 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] whitespace-nowrap shrink-0 cursor-pointer border',
                  selectedCategory === cat
                    ? 'bg-cta border-cta text-cta-fg shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:text-ink hover:bg-subtle',
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </section>

      {filteredShops.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredShops.map((shop) => {
            const isOwnShop = !!(user && !user.isLocalGuest && user.uid === shop.id);
            return (
              <article
                key={shop.id}
                role="link"
                tabIndex={0}
                aria-label={`Visit ${shop.name}`}
                onClick={() =>
                  navigate(`/seller/${shop.id}`, {
                    state: {
                      displayName: shop.name,
                      photoURL: shop.photoURL,
                      username: shop.username,
                      bio: shop.bio,
                    },
                  })
                }
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    navigate(`/seller/${shop.id}`, {
                      state: {
                        displayName: shop.name,
                        photoURL: shop.photoURL,
                        username: shop.username,
                        bio: shop.bio,
                      },
                    });
                  }
                }}
                className="group rounded-3xl bg-surface border border-line-subtle hover:border-line overflow-hidden shadow-card shadow-card-hover transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-200 cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <div>
                  <div className="relative h-32 bg-subtle overflow-hidden border-b border-line-subtle">
                    {shop.bannerURL ? (
                      <img
                        src={shop.bannerURL}
                        alt={shop.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : shop.previewImages.length > 0 ? (
                      <div className="w-full h-full grid grid-cols-3 gap-0.5 bg-surface">
                        {[0, 1, 2].map((idx) =>
                          shop.previewImages[idx] ? (
                            <img
                              key={idx}
                              src={shop.previewImages[idx]}
                              alt=""
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div
                              key={idx}
                              className="w-full h-full bg-subtle flex items-center justify-center"
                            >
                              <Package className="w-4 h-4 text-ink-muted" />
                            </div>
                          ),
                        )}
                      </div>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-hero-from via-subtle to-hero-to flex items-center justify-center">
                        <Store className="w-7 h-7 text-ink-muted" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                  </div>

                  <div className="px-5 pt-4 pb-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="-mt-9 relative z-10 w-14 h-14 rounded-2xl overflow-hidden border-[3px] border-surface bg-subtle shrink-0 shadow-card flex items-center justify-center">
                          {shop.photoURL ? (
                            <img
                              src={shop.photoURL}
                              alt={shop.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-lg font-extrabold text-accent-text">
                              {shop.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-ink group-hover:text-accent-text transition-colors truncate">
                            {shop.name}
                          </h2>
                          <div className="flex items-center gap-1.5 text-xs text-ink-muted truncate">
                            {shop.username && (
                              <span className="text-accent-text font-medium truncate">
                                @{shop.username}
                              </span>
                            )}
                            {shop.username && <span>·</span>}
                            <span className="truncate">{shop.category}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted tabular-nums">
                      <span>
                        <strong className="text-ink font-semibold">{shop.productCount}</strong>{' '}
                        {shop.productCount === 1 ? 'item' : 'items'}
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-ink font-semibold">{shop.followerCount}</strong>{' '}
                        {shop.followerCount === 1 ? 'follower' : 'followers'}
                      </span>
                      {shop.averageRating !== null && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-ink font-semibold">
                            <Star className="w-3.5 h-3.5 text-warning fill-warning" />
                            {shop.averageRating}
                            <span className="text-ink-muted font-normal">({shop.reviewCount})</span>
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2 min-h-[2.25rem]">
                      {shop.bio || 'Independent storefront on SHOPCONN.'}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 flex items-center gap-2.5 border-t border-line-subtle">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/seller/${shop.id}`, {
                        state: {
                          displayName: shop.name,
                          photoURL: shop.photoURL,
                          username: shop.username,
                          bio: shop.bio,
                        },
                      });
                    }}
                    className="flex-1 py-2.5 px-4 bg-subtle hover:bg-cta text-ink hover:text-cta-fg rounded-full text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <span>Visit shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {!isOwnShop && (
                    <button
                      type="button"
                      disabled={togglingFollowId === shop.id}
                      onClick={(e) => handleToggleFollow(e, shop)}
                      className={cn(
                        'py-2.5 px-4 rounded-full text-xs font-semibold border transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
                        shop.isFollowing
                          ? 'bg-accent-soft border-accent-border text-accent-text hover:bg-accent-border/40'
                          : 'bg-surface border-line text-ink hover:border-line-strong hover:bg-subtle',
                      )}
                    >
                      {shop.isFollowing ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-surface rounded-3xl border border-line-subtle">
          <div className="w-14 h-14 rounded-full bg-subtle border border-line-subtle flex items-center justify-center mb-4">
            <Store className="text-ink-muted w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-ink">No open shops found</h3>
          <p className="text-ink-muted text-xs mt-1.5 max-w-sm leading-relaxed">
            {hasActiveFilters
              ? 'No shops match your current filters.'
              : 'No shops listed yet. Be the first creator to launch.'}
          </p>
          {hasActiveFilters ? (
            <button
              onClick={resetFilters}
              className="mt-5 px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
            >
              Reset filters
            </button>
          ) : (
            <button
              onClick={() =>
                navigate(user && !user.isLocalGuest ? `/seller/${user.uid}` : '/profile')
              }
              className="mt-5 px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
            >
              Open your shop
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ShopsPage;
