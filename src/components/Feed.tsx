import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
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
import { useNavigate, useSearchParams } from 'react-router-dom';
import ProductCard, { Product } from './ProductCard';
import { getProducts, getProfiles } from '../lib/store';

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

const VALID_SORTS = new Set<SortOption>(['featured', 'price-asc', 'price-desc', 'newest']);

const Feed: React.FC<FeedProps> = ({ searchQuery = '' }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedCategory = searchParams.get('category') || 'All';
  const rawSort = searchParams.get('sort') as SortOption | null;
  const sortBy: SortOption = rawSort && VALID_SORTS.has(rawSort) ? rawSort : 'featured';
  const inStockOnly = searchParams.get('inStock') === '1';
  const activeSearchTab: 'Products' | 'Shops' =
    searchParams.get('tab') === 'Shops' ? 'Shops' : 'Products';

  const updateFilterParams = (updates: Record<string, string | null>) => {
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

  const setSelectedCategory = (cat: string) =>
    updateFilterParams({ category: cat === 'All' ? null : cat });
  const setSortBy = (sort: SortOption) =>
    updateFilterParams({ sort: sort === 'featured' ? null : sort });
  const setInStockOnly = (val: boolean) =>
    updateFilterParams({ inStock: val ? '1' : null });
  const setActiveSearchTab = (tab: 'Products' | 'Shops') =>
    updateFilterParams({ tab: tab === 'Products' ? null : tab });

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
        (s.bio || '').toLowerCase().includes(q),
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
      if (inStockOnly && product.inventoryCount !== undefined && product.inventoryCount <= 0)
        return false;
      return true;
    });

    if (sortBy === 'price-asc') result.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') result.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest')
      result.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
      );

    return result;
  }, [products, searchQuery, selectedCategory, inStockOnly, sortBy]);

  const resetFilters = () => {
    updateFilterParams({ category: null, sort: null, inStock: null });
  };
  const hasActiveFilters = selectedCategory !== 'All' || inStockOnly || sortBy !== 'featured';

  return (
    <div className="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      {!searchQuery && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-hero-from via-surface to-hero-to border border-line-subtle p-6 sm:p-9 shadow-card">
          <div className="relative z-10 max-w-2xl space-y-3.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft border border-accent-border/70 text-[11px] font-semibold text-accent-text tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Independent creator marketplace</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-ink tracking-[-0.03em] leading-[1.12] [text-wrap:balance]">
              Curated finds &amp; everyday drops from local shops
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed max-w-xl">
              Follow independent fashion labels, handmade makers, and lifestyle curators—shop
              directly from the creators you love.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-ink-secondary">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-success-text flex-shrink-0" />
                <span>Escrow protected</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-accent-text flex-shrink-0" />
                <span>Tracked shipping</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Gem className="w-4 h-4 text-warning-text flex-shrink-0" />
                <span>Verified shops</span>
              </div>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="absolute -right-12 -top-12 w-72 h-72 bg-accent/10 rounded-full blur-3xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute right-24 -bottom-16 w-56 h-56 bg-warning/10 rounded-full blur-3xl pointer-events-none"
          />
        </section>
      )}

      {searchQuery && (
        <div className="bg-surface p-4 rounded-2xl border border-line-subtle shadow-card space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs text-ink-muted">Search results for</p>
              <h2 className="text-lg font-bold text-ink tracking-tight">"{searchQuery}"</h2>
            </div>
            <div className="flex items-center gap-1 bg-subtle p-1 rounded-full border border-line-subtle">
              <button
                onClick={() => setActiveSearchTab('Products')}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer tabular-nums',
                  activeSearchTab === 'Products'
                    ? 'bg-cta text-cta-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink',
                )}
              >
                Products ({processedProducts.length})
              </button>
              <button
                onClick={() => setActiveSearchTab('Shops')}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer tabular-nums',
                  activeSearchTab === 'Shops'
                    ? 'bg-cta text-cta-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink',
                )}
              >
                Shops ({matchingAccounts.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {(!searchQuery || activeSearchTab === 'Products') && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {FEED_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-4 py-2 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] whitespace-nowrap cursor-pointer select-none border flex-shrink-0 active:scale-[0.98]',
                  selectedCategory === cat
                    ? 'bg-cta border-cta text-cta-fg shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong hover:bg-subtle',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-2 border-b border-line-subtle text-xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => setInStockOnly(!inStockOnly)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                  inStockOnly
                    ? 'bg-accent-soft border-accent-border text-accent-text'
                    : 'bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong',
                )}
              >
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    inStockOnly ? 'bg-accent' : 'bg-line-strong',
                  )}
                />
                <span>In stock only</span>
              </button>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="text-xs font-semibold text-ink-muted hover:text-ink flex items-center gap-1 py-1 px-2 rounded-full hover:bg-subtle transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 bg-surface border border-line rounded-full px-3 py-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-ink-muted" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="bg-transparent text-xs text-ink font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer pr-1"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-surface border border-line-subtle overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/5] sm:aspect-square bg-muted" />
                <div className="p-3.5 space-y-2.5">
                  <div className="h-3 w-2/3 bg-subtle rounded" />
                  <div className="h-4 w-full bg-subtle rounded" />
                  <div className="h-4 w-1/3 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : searchQuery && activeSearchTab === 'Shops' ? (
          <div className="space-y-4">
            {matchingAccounts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchingAccounts.map((acc) => (
                  <div
                    key={acc.uid}
                    onClick={() => navigate(`/seller/${acc.uid}`)}
                    className="p-4 bg-surface hover:bg-subtle/60 border border-line-subtle hover:border-line-strong rounded-2xl cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-card shadow-card-hover flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-line flex-shrink-0 flex items-center justify-center bg-subtle">
                        {acc.photoURL ? (
                          <img
                            src={acc.photoURL}
                            alt={acc.displayName || 'Shop'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-accent-soft text-accent-text font-bold text-base">
                            {(acc.displayName || 'S')[0].toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-ink group-hover:text-accent-text transition-colors truncate">
                          {acc.displayName}
                        </h4>
                        {acc.username && (
                          <p className="text-accent-text text-xs font-medium">@{acc.username}</p>
                        )}
                        {acc.bio && (
                          <p className="text-ink-muted text-xs truncate mt-0.5">{acc.bio}</p>
                        )}
                      </div>
                    </div>
                    <button className="text-xs font-semibold text-cta-fg bg-cta hover:bg-cta-hover px-3.5 py-1.5 rounded-full transition-colors flex-shrink-0 cursor-pointer">
                      Visit
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-surface rounded-3xl border border-line-subtle">
                <div className="w-14 h-14 rounded-full bg-subtle border border-line-subtle flex items-center justify-center mb-3">
                  <Store className="text-ink-muted w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-ink">No shops found</h3>
                <p className="text-ink-muted text-xs mt-1 max-w-[240px]">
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
              <div className="flex flex-col items-center justify-center py-24 px-6 text-center bg-surface rounded-3xl border border-line-subtle">
                <div className="w-16 h-16 rounded-full bg-subtle border border-line-subtle flex items-center justify-center mb-4">
                  <ShoppingBag className="text-ink-muted w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-ink">No products found</h3>
                <p className="text-ink-muted text-xs mt-1.5 max-w-sm leading-relaxed">
                  Try picking another category or clearing your active filters.
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="mt-5 px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
                  >
                    Reset filters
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
