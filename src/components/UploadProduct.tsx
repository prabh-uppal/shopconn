import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  X,
  Maximize2,
  Minimize2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { addProduct, getProfile, upsertProfile } from '../lib/store';

const UploadProduct = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    inventoryCount: '1',
    category: "Men's Fashion",
  });
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<'portrait' | 'square'>('portrait');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const removeImage = (index: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
    if (activeImageIndex >= index && activeImageIndex > 0) setActiveImageIndex((prev) => prev - 1);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setIsUploadingImages(true);
    setUploadError(null);
    try {
      if (!user || user.isLocalGuest) throw new Error('Not authenticated');
      const newUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        if (imageUrls.length + newUrls.length >= 6) break;
        const file = files[i];
        const compressed = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              let { width, height } = img;
              const max = 500;
              if (width > height) {
                if (width > max) {
                  height *= max / width;
                  width = max;
                }
              } else {
                if (height > max) {
                  width *= max / height;
                  height = max;
                }
              }
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                reject(new Error('Canvas error'));
                return;
              }
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg', 0.5));
            };
            img.onerror = () => reject(new Error('Image load error'));
            img.src = event.target?.result as string;
          };
          reader.onerror = () => reject(new Error('File read error'));
        });
        newUrls.push(compressed);
      }
      setImageUrls((prev) => [...prev, ...newUrls].slice(0, 6));
    } catch (error: any) {
      setUploadError(error?.message || 'Failed to upload images.');
    } finally {
      setIsUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    if (imageUrls.length < 1) {
      setUploadError('Please select at least 1 product photo before publishing.');
      return;
    }
    if (!user || user.isLocalGuest) {
      setUploadError('Please sign in to publish a product listing.');
      return;
    }
    setLoading(true);
    try {
      let profile = getProfile(user.uid);
      if (!profile) {
        profile = {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          role: 'seller',
        };
        upsertProfile(profile);
      } else if (profile.role !== 'seller') {
        upsertProfile({ ...profile, role: 'seller' });
      }
      addProduct({
        title: form.title,
        description: form.description,
        price: parseFloat(form.price),
        inventoryCount: parseInt(form.inventoryCount, 10) || 1,
        category: form.category,
        imageUrls,
        aspectRatio,
        sellerId: user.uid,
        sellerName: profile.displayName || user.displayName,
        createdAt: new Date().toISOString(),
      });
      navigate('/');
    } catch {
      setUploadError('Failed to create product. Please check your entries and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-canvas min-h-dvh text-ink overflow-y-auto overflow-x-hidden relative">
      <div className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-line-subtle px-4 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-2 bg-subtle rounded-full hover:bg-muted text-ink transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-sm font-bold tracking-tight">New listing</h1>
        <div className="w-9" />
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 pb-32">
        <form onSubmit={handleSubmit} className="space-y-8">
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                Step 1 · Product photos
              </h3>
              <span
                className={cn(
                  'text-[11px] font-semibold px-2.5 py-1 rounded-full border tabular-nums',
                  imageUrls.length < 1
                    ? 'bg-danger-soft text-danger-text border-danger-border'
                    : 'bg-success-soft text-success-text border-success-border',
                )}
              >
                {imageUrls.length} selected {imageUrls.length < 1 ? '(min 1)' : '(ready)'}
              </span>
            </div>
            {uploadError && (
              <div
                role="alert"
                className="rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-danger-text text-xs font-medium"
              >
                {uploadError}
              </div>
            )}

            {imageUrls.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'w-full max-w-sm mx-auto aspect-square max-h-[300px] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-4 cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow] group',
                  isUploadingImages
                    ? 'bg-subtle border-line'
                    : 'bg-surface border-line hover:bg-accent-soft/40 hover:border-accent',
                )}
              >
                {isUploadingImages ? (
                  <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-subtle flex items-center justify-center group-hover:scale-105 group-hover:bg-accent-soft transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-200">
                      <Camera className="w-7 h-7 text-ink-muted group-hover:text-accent-text transition-colors" />
                    </div>
                    <div className="text-center space-y-1">
                      <h3 className="text-base font-bold text-ink group-hover:text-accent-text transition-colors">
                        Select photos
                      </h3>
                      <p className="text-xs text-ink-muted max-w-[200px]">
                        Upload 1 to 6 crisp product shots
                      </p>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="relative w-full max-w-sm mx-auto rounded-3xl overflow-hidden bg-surface border border-line-subtle shadow-card">
                  <div
                    className={cn(
                      'relative w-full overflow-hidden transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-300 bg-subtle flex items-center justify-center',
                      aspectRatio === 'portrait'
                        ? 'aspect-[4/5] max-h-[500px]'
                        : 'aspect-square max-h-[400px]',
                    )}
                  >
                    <img
                      src={imageUrls[activeImageIndex] || imageUrls[0]}
                      alt="Preview"
                      className="w-full h-full object-cover select-none"
                    />
                    <div className="absolute top-3.5 left-3.5 bg-scrim backdrop-blur-md text-scrim-fg text-[10px] font-bold uppercase px-2.5 py-1 rounded-md z-10 tracking-wider">
                      {form.title.trim() || 'Product name'}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAspectRatio((prev) => (prev === 'square' ? 'portrait' : 'square'))
                      }
                      className="absolute bottom-3.5 left-3.5 flex items-center gap-1.5 px-3 py-1.5 bg-scrim hover:bg-scrim/90 backdrop-blur-md rounded-full text-scrim-fg text-[11px] font-semibold shadow-md z-20 cursor-pointer"
                    >
                      {aspectRatio === 'square' ? (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Switch to 4:5</span>
                        </>
                      ) : (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Switch to 1:1</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 snap-x max-w-sm mx-auto w-full">
                  {imageUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'relative w-20 h-20 flex-shrink-0 rounded-2xl overflow-hidden snap-center cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow] border-2',
                        activeImageIndex === idx
                          ? 'border-accent scale-105'
                          : 'border-transparent opacity-65 hover:opacity-100',
                      )}
                      onClick={() => setActiveImageIndex(idx)}
                    >
                      <img src={url} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(idx);
                        }}
                        className="absolute top-1 right-1 p-1 bg-scrim hover:bg-danger rounded-full text-scrim-fg transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingImages || imageUrls.length >= 6}
                    className={cn(
                      'w-20 h-20 flex-shrink-0 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1 transition-[transform,background-color,border-color,color,opacity,box-shadow] group cursor-pointer',
                      isUploadingImages
                        ? 'bg-subtle border-line cursor-wait'
                        : imageUrls.length >= 6
                          ? 'opacity-30 cursor-not-allowed border-line'
                          : 'bg-surface border-line hover:bg-accent-soft/40 hover:border-accent',
                    )}
                  >
                    {isUploadingImages ? (
                      <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Camera className="w-4 h-4 text-ink-muted group-hover:text-accent-text" />
                        <span className="text-[10px] font-semibold text-ink-muted group-hover:text-accent-text">
                          Add
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageUpload}
            />
          </section>

          <section className="space-y-5 bg-surface border border-line-subtle rounded-3xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                Step 2 · Details
              </h3>
              <div className="h-px flex-1 bg-line-subtle" />
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Product name
                </label>
                <input
                  required
                  type="text"
                  placeholder="Vintage leather jacket…"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow] placeholder:text-ink-muted"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Description
                </label>
                <textarea
                  required
                  placeholder="Share fabric, sizing, or the story behind this piece…"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink h-28 resize-none focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow] placeholder:text-ink-muted"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Price (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted font-bold text-sm">
                      ₹
                    </span>
                    <input
                      required
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="w-full bg-canvas border border-line rounded-xl pl-8 pr-3.5 py-3 text-sm text-ink focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow] placeholder:text-ink-muted tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full bg-canvas border border-line rounded-xl px-3.5 py-3 text-sm text-ink focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  >
                    {[
                      "Men's Fashion",
                      "Women's Fashion",
                      'Kids Wear',
                      'Electronics',
                      'Home Decor',
                      'Books & Stationery',
                      'Beauty',
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Stock count
                  </label>
                  <input
                    required
                    type="number"
                    inputMode="numeric"
                    min="1"
                    placeholder="1"
                    value={form.inventoryCount}
                    onChange={(e) => setForm({ ...form, inventoryCount: e.target.value })}
                    className="w-full bg-canvas border border-line rounded-xl px-3.5 py-3 text-sm text-ink focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow] placeholder:text-ink-muted tabular-nums"
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="p-4 bg-accent-soft rounded-2xl border border-accent-border/70 flex gap-3 items-start">
            <AlertCircle className="w-4 h-4 text-accent-text flex-shrink-0 mt-0.5" />
            <p className="text-xs text-ink-secondary leading-relaxed">
              Natural lighting and clear sizing notes help listings sell much faster.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || isUploadingImages || !form.title || !form.price || imageUrls.length < 1}
            className={cn(
              'w-full py-4 rounded-full font-bold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2',
              loading || isUploadingImages || !form.title || !form.price || imageUrls.length < 1
                ? 'bg-muted text-ink-muted cursor-not-allowed'
                : 'bg-accent hover:bg-accent-hover text-accent-fg shadow-accent active:scale-[0.98] cursor-pointer',
            )}
          >
            {loading ? (
              <span>Publishing…</span>
            ) : (
              <>
                <span>Publish product</span>
                <CheckCircle2 className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default UploadProduct;
