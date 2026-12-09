import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Search,
  Store,
  Sparkles,
  ArrowUpDown,
  ShieldCheck,
  Truck,
  Gem,
  X,
  ShoppingBag,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import ProductCard, { Product } from './ProductCard';
import { getProducts } from '../lib/store';
import { getProfiles } from '../lib/store';

interface FeedProps {
  searchQuery?: string;
  isSearchOpen?: boolean;
}

const FEED_CATEGORIES = [
  'All',
  "Men's Fashion",
  "Women's Fashion",
  'Kids Wear',
  'Electronics',
  'Home Decor',
  'Books & Stationery',
  'Beauty',
];

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

const Feed: React.FC<FeedProps> = ({
  searchQuery = '',
  isSearchOpen = false,
}) => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [activeSearchTab, setActiveSearchTab] = useState<'Products' | 'Shops'>(
    'Products'
  );

  useEffect(() => {
    setProducts(getProducts().filter((p) => !p.type || p.type === 'post'));
    setLoading(false);
  }, []);

  const sellers = useMemo(() => {
    return getProfiles().filter((p) => p.role === 'seller');
  }, []);

  const matchingAccounts = useMemo(() => {
    if (!searchQuery.trim()) return sellers;
    const q = searchQuery.toLowerCase();
    return sellers.filter(
      (s) =>
        (s.displayName || '').toLowerCase().includes(q) ||
        (s.username || '').toLowerCase().includes(q) ||
        (s.bio || '').toLowerCase().includes(q)
    );
  }, [sellers, searchQuery]);

  const processedProducts = useMemo(() => {
    const result = products.filter((product) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !product.title?.toLowerCase().includes(q) &&
          !product.description?.toLowerCase().includes(q) &&
          !product.category?.toLowerCase().includes(q) &&
          !product.sellerName?.toLowerCase().includes(q)
        )
          return false;
      }
      if (
        selectedCategory !== 'All' &&
        product.category?.toLowerCase() !== selectedCategory.toLowerCase()
      )
        return false;
      if (
        inStockOnly &&
        product.inventoryCount !== undefined &&
        product.inventoryCount <= 0
      )
        return false;
      return true;
    });

    if (sortBy === 'price-asc') result.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') result.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest')
      result.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );

    return result;
  }, [products, searchQuery, selectedCategory, inStockOnly, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSortBy('featured');
    setInStockOnly(false);
  };
  const hasActiveFilters =
    selectedCategory !== 'All' || inStockOnly || sortBy !== 'featured';

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 space-y-6">
      {!searchQuery && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950/70 via-zinc-900 to-zinc-950 border border-purple-900/40 p-5 sm:p-8 shadow-2xl">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-widest">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Independent Creator Marketplace</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Curated Finds & Artisan Lifestyle Drops
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-xl">
              Discover authentic handmade crafts, independent fashion labels,
              and lifestyle essentials.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-[11px] sm:text-xs text-zinc-300">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>100% Escrow Protected</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span>Tracked Express Shipping</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Gem className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Verified Independent Sellers</span>
              </div>
            </div>
          </div>
          <div className="absolute right-0 top-0 -mt-10 -mr-10 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        </div>
      )}

      {searchQuery && (
        <div className="bg-zinc-900/40 p-4 rounded-2xl border border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <p className="text-xs text-zinc-400">Search results for:</p>
              <h2 className="text-lg font-bold text-white tracking-tight">
                "{searchQuery}"
              </h2>
            </div>
            <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
              <button
                onClick={() => setActiveSearchTab('Products')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  activeSearchTab === 'Products'
                    ? 'bg-purple-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                )}
              >
                Products ({processedProducts.length})
              </button>
              <button
                onClick={() => setActiveSearchTab('Shops')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  activeSearchTab === 'Shops'
                    ? 'bg-purple-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                )}
              >
                Shops ({matchingAccounts.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {(!searchQuery || activeSearchTab === 'Products') && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide py-1">
            {FEED_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer select-none border flex-shrink-0',
                  selectedCategory === cat
                    ? 'bg-purple-600 border-purple-500 text-white shadow-md'
                    : 'bg-zinc-900/70 border-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-800'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 pb-1 border-b border-zinc-900/60 text-xs">
            <div className="flex-1 min-w-[240px] flex items-center justify-between gap-4 flex-wrap">
              <button
                onClick={() => setInStockOnly(!inStockOnly)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer',
                  inStockOnly
                    ? 'bg-purple-950/40 border-purple-500/40 text-purple-300'
                    : 'bg-zinc-900/50 border-zinc-800/60 text-zinc-400 hover:text-white'
                )}
              >
                <span
                  className={cn(
                    'w-2 h-2 rounded-full',
                    inStockOnly ? 'bg-purple-400' : 'bg-zinc-600'
                  )}
                />
                <span>In Stock Only</span>
              </button>
              <div className="flex items-center gap-1.5 bg-zinc-900/80 border border-zinc-800/80 rounded-xl px-2.5 py-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer pr-1"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="newest">Newest Arrivals</option>
                </select>
              </div>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="text-xs font-bold text-zinc-400 hover:text-white flex items-center gap-1 py-1 px-1.5 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-500 border-t-transparent" />
            <p className="text-xs text-zinc-500 font-medium">
              Loading collection...
            </p>
          </div>
        ) : searchQuery && activeSearchTab === 'Shops' ? (
          <div className="space-y-4">
            {matchingAccounts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchingAccounts.map((acc) => (
                  <div
                    key={acc.uid}
                    onClick={() => navigate(`/seller/${acc.uid}`)}
                    className="p-4 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/80 hover:border-purple-500/40 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-zinc-800 flex-shrink-0 flex items-center justify-center bg-zinc-950">
                        {acc.photoURL ? (
                          <img
                            src={acc.photoURL}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-purple-950/30 text-purple-400 font-bold text-base">
                            {(acc.displayName || 'S')[0].toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                          {acc.displayName}
                        </h4>
                        {acc.username && (
                          <p className="text-purple-400 text-xs font-medium">
                            @{acc.username}
                          </p>
                        )}
                        {acc.bio && (
                          <p className="text-zinc-500 text-xs truncate mt-0.5">
                            {acc.bio}
                          </p>
                        )}
                      </div>
                    </div>
                    <button className="text-xs font-bold text-purple-400 bg-purple-950/40 hover:bg-purple-900/60 border border-purple-500/20 px-3 py-1.5 rounded-xl transition-all flex-shrink-0">
                      Visit Shop
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-center mb-3">
                  <Store className="text-zinc-500 w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-white">No shops found</h3>
                <p className="text-zinc-500 text-xs mt-1 max-w-[240px]">
                  No stores matching "{searchQuery}" were found.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div>
            {processedProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5 animate-in fade-in duration-300">
                {processedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 px-6 text-center bg-zinc-900/20 rounded-3xl border border-zinc-900">
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
                  <ShoppingBag className="text-zinc-500 w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white">
                  No products found
                </h3>
                <p className="text-zinc-500 text-xs mt-1.5 max-w-sm leading-relaxed">
                  Try adjusting categories or clearing filters.
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="mt-5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Feed;
