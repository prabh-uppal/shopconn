import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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

const ShopsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<ShopSort>('products');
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
        message: `${user.displayName || 'Someone'} started following your shop!`,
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
    setSelectedCategory('All');
    setSearchQuery('');
    setSortBy('products');
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-900">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-widest">
            <Store className="w-4 h-4" />
            <span>Creator Storefronts</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Open Shops
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Browse independent boutiques and verified creators on shopconn.
          </p>
        </div>
        <button
          onClick={() => navigate(user && !user.isLocalGuest ? `/seller/${user.uid}` : '/profile')}
          className="self-start sm:self-auto w-fit inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
        >
          <Store className="w-4 h-4" />
          <span>Open Store</span>
        </button>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shops by name, @username..."
              className="w-full pl-10 pr-9 py-2.5 bg-zinc-900/80 text-white rounded-xl border border-zinc-800/80 focus:border-purple-500 outline-none text-xs sm:text-sm placeholder:text-zinc-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
            <span className="text-zinc-400 font-medium tabular-nums">
              <strong className="text-white font-bold">{filteredShops.length}</strong>{' '}
              {filteredShops.length === 1 ? 'shop' : 'shops'}
            </span>
            <div className="flex items-center gap-1.5 bg-zinc-900/80 border border-zinc-800/80 rounded-xl px-2.5 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ShopSort)}
                className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer pr-1"
              >
                <option value="products">Most Products</option>
                <option value="rating">Top Rated</option>
                <option value="followers">Most Followed</option>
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
                  'px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border',
                  selectedCategory === cat
                    ? 'bg-purple-600 border-purple-500 text-white shadow-md'
                    : 'bg-zinc-900/70 border-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-800',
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
                className="group rounded-3xl bg-zinc-900/50 hover:bg-zinc-900/90 border border-zinc-800/80 hover:border-purple-500/40 overflow-hidden transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-28 bg-zinc-950 overflow-hidden border-b border-zinc-800/60">
                    {shop.bannerURL ? (
                      <img
                        src={shop.bannerURL}
                        alt=""
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : shop.previewImages.length > 0 ? (
                      <div className="w-full h-full grid grid-cols-3 gap-0.5 bg-zinc-950">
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
                              className="w-full h-full bg-zinc-900/80 flex items-center justify-center"
                            >
                              <Package className="w-4 h-4 text-zinc-700" />
                            </div>
                          ),
                        )}
                      </div>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-950/40 via-zinc-900 to-zinc-950 flex items-center justify-center">
                        <Store className="w-7 h-7 text-zinc-700" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
                  </div>
                  <div className="px-5 pt-4 pb-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="-mt-9 relative z-10 w-14 h-14 rounded-2xl overflow-hidden border-2 border-zinc-950 bg-zinc-900 shrink-0 shadow-lg flex items-center justify-center">
                          {shop.photoURL ? (
                            <img
                              src={shop.photoURL}
                              alt={shop.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-lg font-extrabold text-purple-400">
                              {shop.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                            {shop.name}
                          </h2>
                          <div className="flex items-center gap-1.5 text-xs text-zinc-400 truncate">
                            {shop.username && (
                              <span className="text-purple-400 font-medium truncate">
                                @{shop.username}
                              </span>
                            )}
                            {shop.username && <span>·</span>}
                            <span className="truncate">{shop.category}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400 tabular-nums">
                      <span>
                        <strong className="text-zinc-200 font-semibold">{shop.productCount}</strong>{' '}
                        {shop.productCount === 1 ? 'item' : 'items'}
                      </span>
                      <span className="text-zinc-600">·</span>
                      <span>
                        <strong className="text-zinc-200 font-semibold">
                          {shop.followerCount}
                        </strong>{' '}
                        {shop.followerCount === 1 ? 'follower' : 'followers'}
                      </span>
                      {shop.averageRating !== null && (
                        <>
                          <span className="text-zinc-600">·</span>
                          <span className="inline-flex items-center gap-1 text-zinc-200 font-semibold">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            {shop.averageRating}
                            <span className="text-zinc-500 font-normal">({shop.reviewCount})</span>
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2 min-h-[2.25rem]">
                      {shop.bio || 'Independent storefront on shopconn.'}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-2 flex items-center gap-2.5 border-t border-zinc-800/40">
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
                    className="flex-1 py-2.5 px-4 bg-zinc-800/80 hover:bg-purple-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <span>Visit Shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {!isOwnShop && (
                    <button
                      type="button"
                      disabled={togglingFollowId === shop.id}
                      onClick={(e) => handleToggleFollow(e, shop)}
                      className={cn(
                        'py-2.5 px-3.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
                        shop.isFollowing
                          ? 'bg-purple-600/15 border-purple-500/40 text-purple-300 hover:bg-purple-600/25'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700',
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
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-zinc-900/20 rounded-3xl border border-zinc-900">
          <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
            <Store className="text-zinc-500 w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-white">No open shops found</h3>
          <p className="text-zinc-500 text-xs mt-1.5 max-w-sm leading-relaxed">
            {hasActiveFilters
              ? 'No shops match your filters.'
              : 'No shops listed yet. Be the first!'}
          </p>
          {hasActiveFilters ? (
            <button
              onClick={resetFilters}
              className="mt-5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              Reset Filters
            </button>
          ) : (
            <button
              onClick={() =>
                navigate(user && !user.isLocalGuest ? `/seller/${user.uid}` : '/profile')
              }
              className="mt-5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              Open Your Shop
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ShopsPage;
