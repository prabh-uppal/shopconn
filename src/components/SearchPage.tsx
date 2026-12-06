import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sparkles, TrendingUp, Store, ShoppingBag, X } from 'lucide-react';
import { cn } from '../lib/utils';
import ProductCard, { Product } from './ProductCard';
import { getProducts, getProfiles } from '../lib/store';

interface SearchPageProps {
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
}

type SearchTab = 'TOP' | 'SHOPS' | 'PRODUCTS';

function formatExactINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

const SearchPage: React.FC<SearchPageProps> = ({ searchQuery: externalQuery, setSearchQuery: setExternalQuery }) => {
  const navigate = useNavigate();
  const [internalQuery, setInternalQuery] = useState(externalQuery ?? '');
  const [activeTab, setActiveTab] = useState<SearchTab>('TOP');

  const searchQuery = externalQuery !== undefined ? externalQuery : internalQuery;
  const updateQuery = (value: string) => { setInternalQuery(value); if (setExternalQuery) setExternalQuery(value); };

  const products = useMemo(() => getProducts().filter(p => !p.type || p.type === 'post'), []);
  const sellers = useMemo(() => getProfiles().filter(p => p.role === 'seller' && !p.vacationMode), []);

  const allShops = useMemo(() => {
    const productCountMap = new Map<string, number>();
    products.forEach(p => { if (p.sellerId) productCountMap.set(p.sellerId, (productCountMap.get(p.sellerId) || 0) + 1); });
    return sellers.map(s => ({
      id: s.uid,
      name: (s.displayName || 'Independent Shop').trim(),
      username: (s.username || s.displayName?.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'shop'),
      photoURL: s.photoURL || '',
      bio: s.bio || '',
      category: s.shopCategory || 'Marketplace',
      productCount: productCountMap.get(s.uid) || 0,
    })).sort((a, b) => b.productCount - a.productCount);
  }, [sellers, products]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allShops;
    return allShops.filter(s => s.name.toLowerCase().includes(q) || s.username.toLowerCase().includes(q) || s.category.toLowerCase().includes(q) || s.bio.toLowerCase().includes(q));
  }, [allShops, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return products;
    return products.filter(p => p.title?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q) || p.sellerName?.toLowerCase().includes(q));
  }, [products, searchQuery]);

  const openShop = (shop: typeof allShops[0]) => navigate(`/seller/${shop.id}`, { state: { displayName: shop.name, photoURL: shop.photoURL, username: shop.username, bio: shop.bio } });

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24 md:pb-12">
      <div className="sticky top-0 z-30 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-900">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 pb-2.5 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            <input autoFocus type="text" value={searchQuery} onChange={e => updateQuery(e.target.value)} placeholder="Search products, shops..." className="w-full pl-10 pr-9 py-2.5 bg-zinc-900/60 text-white rounded-2xl border-2 border-purple-500/90 focus:border-purple-400 outline-none placeholder:text-zinc-500 text-sm transition-colors" />
            {searchQuery && <button type="button" onClick={() => updateQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"><X className="w-4 h-4" /></button>}
          </div>
          <button type="button" onClick={() => { updateQuery(''); navigate('/'); }} className="text-sm font-semibold text-zinc-400 hover:text-white px-2 py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors">Cancel</button>
        </div>
        <div className="max-w-5xl mx-auto grid grid-cols-3">
          {(['TOP', 'SHOPS', 'PRODUCTS'] as SearchTab[]).map(tab => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={cn('relative py-3 text-xs font-extrabold uppercase tracking-wider text-center transition-colors cursor-pointer whitespace-nowrap', activeTab === tab ? 'text-white' : 'text-zinc-500 hover:text-zinc-300')}>
              {tab}
              {activeTab === tab && <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-purple-500 rounded-t-full" />}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-5 space-y-6">
        {activeTab === 'TOP' ? (
          <>
            <section>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-zinc-400"><Sparkles className="w-4 h-4 text-purple-400 shrink-0" /><span>{searchQuery.trim() ? 'Matching Shops' : 'Discover Shops'}</span></div>
                {filteredShops.length > 0 && <button type="button" onClick={() => setActiveTab('SHOPS')} className="text-xs font-bold tracking-wider uppercase text-purple-400 hover:text-purple-300 transition-colors cursor-pointer whitespace-nowrap">SEE ALL</button>}
              </div>
              {filteredShops.length > 0 ? (
                <div className="flex gap-2.5 sm:gap-3 overflow-x-auto scrollbar-hide pb-1">
                  {filteredShops.map(shop => (
                    <button key={shop.id} type="button" onClick={() => openShop(shop)} className="w-[calc((100%-20px)/3)] sm:w-[152px] md:w-[168px] shrink-0 bg-zinc-900/45 hover:bg-zinc-900 border border-zinc-800/80 hover:border-purple-500/40 rounded-2xl px-2.5 py-3.5 text-center transition-all cursor-pointer flex flex-col items-center group">
                      <div className="w-14 h-14 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700/70 mb-2.5 flex items-center justify-center shrink-0">
                        {shop.photoURL ? <img src={shop.photoURL} alt={shop.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /> : <span className="text-base font-extrabold text-purple-400">{shop.name.charAt(0).toUpperCase()}</span>}
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-white truncate w-full group-hover:text-purple-300 transition-colors">{shop.name}</p>
                      <p className="text-[11px] sm:text-xs text-purple-400 truncate w-full mt-0.5">@{shop.username}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-6 px-4 rounded-2xl bg-zinc-900/30 border border-zinc-900 text-center text-xs text-zinc-500">No shops matched "{searchQuery}".</div>
              )}
            </section>

            <section>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-zinc-400"><TrendingUp className="w-4 h-4 text-zinc-400 shrink-0" /><span>{searchQuery.trim() ? 'Matching Products' : 'Explore Collection'}</span></div>
              </div>
              {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                  {filteredProducts.map(product => {
                    const imgUrl = product.imageUrls?.[0];
                    return (
                      <button key={product.id} type="button" onClick={() => navigate(`/product/${product.id}`)} className="group relative aspect-square w-full rounded-xl sm:rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800/70 hover:border-purple-500/50 transition-all cursor-pointer text-left" title={product.title}>
                        {imgUrl ? <img src={imgUrl} alt={product.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /> : <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900 text-zinc-600 p-2"><ShoppingBag className="w-6 h-6 mb-1" /><span className="text-[10px] text-center line-clamp-2">{product.title}</span></div>}
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 sm:px-2 py-0.5 rounded-md bg-[#09090b]/80 backdrop-blur-sm text-[#fafafa] text-[10px] sm:text-xs font-bold tabular-nums shadow-sm">{formatExactINR(product.price)}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 px-4 rounded-3xl bg-zinc-900/20 border border-zinc-900 text-center">
                  <ShoppingBag className="w-8 h-8 text-zinc-600 mb-3" />
                  <p className="text-sm font-bold text-white">No products found</p>
                  <p className="text-xs text-zinc-500 mt-1 max-w-xs">Try searching with different keywords.</p>
                </div>
              )}
            </section>
          </>
        ) : activeTab === 'SHOPS' ? (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-zinc-400"><Store className="w-4 h-4 text-purple-400" /><span>{filteredShops.length} {filteredShops.length === 1 ? 'Shop' : 'Shops'}</span></div>
            {filteredShops.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredShops.map(shop => (
                  <button key={shop.id} type="button" onClick={() => openShop(shop)} className="p-4 bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800/80 hover:border-purple-500/40 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3 text-left group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-zinc-700/70 bg-zinc-800 shrink-0 flex items-center justify-center">
                        {shop.photoURL ? <img src={shop.photoURL} alt={shop.name} className="w-full h-full object-cover" /> : <span className="text-base font-extrabold text-purple-400">{shop.name.charAt(0).toUpperCase()}</span>}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors truncate">{shop.name}</h3>
                        <p className="text-xs text-purple-400 font-medium truncate">@{shop.username}</p>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5 tabular-nums">{shop.productCount} {shop.productCount === 1 ? 'item' : 'items'} · {shop.category}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-purple-400 bg-purple-950/40 border border-purple-500/20 px-3 py-1.5 rounded-xl shrink-0">Visit</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-zinc-900/20 rounded-3xl border border-zinc-900">
                <Store className="w-8 h-8 text-zinc-600 mb-3" />
                <h3 className="text-sm font-bold text-white">No shops found</h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs">No shops matching "{searchQuery}" were found.</p>
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-zinc-400"><ShoppingBag className="w-4 h-4 text-purple-400" /><span>{filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'}</span></div>
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {filteredProducts.map(product => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-zinc-900/20 rounded-3xl border border-zinc-900">
                <ShoppingBag className="w-8 h-8 text-zinc-600 mb-3" />
                <h3 className="text-sm font-bold text-white">No products found</h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs">No products matching "{searchQuery}" were found.</p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
