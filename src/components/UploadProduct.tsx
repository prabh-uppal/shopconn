import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, X, Maximize2, Minimize2, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { addProduct, getProfile, upsertProfile } from '../lib/store';

const UploadProduct = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', price: '', inventoryCount: '1', category: "Men's Fashion" });
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<'portrait' | 'square'>('portrait');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const removeImage = (index: number) => {
    setImageUrls(prev => prev.filter((_, i) => i !== index));
    if (activeImageIndex >= index && activeImageIndex > 0) setActiveImageIndex(prev => prev - 1);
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
              if (width > height) { if (width > max) { height *= max / width; width = max; } }
              else { if (height > max) { width *= max / height; height = max; } }
              canvas.width = width; canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) { reject(new Error('Canvas error')); return; }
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
      setImageUrls(prev => [...prev, ...newUrls].slice(0, 6));
    } catch (error: any) {
      setUploadError(error?.message || 'Failed to upload images.');
    } finally {
      setIsUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageUrls.length < 1) { alert('Please select at least 1 photo.'); return; }
    if (!user || user.isLocalGuest) { alert('You must be logged in to create a product.'); return; }
    setLoading(true);
    try {
      let profile = getProfile(user.uid);
      if (!profile) {
        profile = { uid: user.uid, displayName: user.displayName, email: user.email, photoURL: user.photoURL, role: 'seller' };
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
    } catch (error) {
      alert('Failed to create product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-black min-h-screen text-white overflow-y-auto overflow-x-hidden relative">
      <div className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-900 px-4 py-4 flex items-center justify-between">
        <button type="button" onClick={() => navigate(-1)} className="p-2 bg-zinc-900 rounded-full hover:bg-zinc-800 transition-colors"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-sm font-black uppercase tracking-widest">New Product</h1>
        <div className="w-9" />
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 pb-32">
        <form onSubmit={handleSubmit} className="space-y-10">
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.15em]">Step 1: Product Photos</h3>
              <span className={cn("text-[10px] font-bold px-2.5 py-1 rounded-lg border", imageUrls.length < 1 ? "bg-rose-500/10 text-rose-500 border-rose-500/20" : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20")}>{imageUrls.length} selected {imageUrls.length < 1 ? "(Min 1)" : "(Valid)"}</span>
              {uploadError && <div className="text-red-500 text-xs mt-2">{uploadError}</div>}
            </div>

            {imageUrls.length === 0 ? (
              <div onClick={() => fileInputRef.current?.click()} className={cn("w-full max-w-sm mx-auto aspect-square max-h-[300px] rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center gap-4 cursor-pointer transition-all group", isUploadingImages ? "bg-zinc-900 border-zinc-800" : "bg-zinc-950 border-zinc-900 hover:bg-zinc-900 hover:border-purple-500/50")}>
                {isUploadingImages ? <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" /> : (
                  <>
                    <div className="w-16 h-16 rounded-[24px] bg-zinc-900 flex items-center justify-center group-hover:scale-110 group-hover:bg-purple-500/10 transition-all duration-300"><Camera className="w-8 h-8 text-zinc-600 group-hover:text-purple-400 transition-colors" /></div>
                    <div className="text-center space-y-2"><h3 className="text-lg font-bold text-white group-hover:text-purple-400 transition-colors">Select Photos</h3><p className="text-sm font-medium text-zinc-500 max-w-[200px]">Add 1 to 6 photos</p></div>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="relative w-full max-w-sm mx-auto rounded-[32px] overflow-hidden bg-zinc-950 border border-zinc-900/80 shadow-2xl">
                  <div className={cn("relative w-full overflow-hidden transition-all duration-300 bg-zinc-900 flex items-center justify-center", aspectRatio === 'portrait' ? "aspect-[4/5] max-h-[500px]" : "aspect-square max-h-[400px]")}>
                    <img src={imageUrls[activeImageIndex] || imageUrls[0]} alt="Preview" className="w-full h-full object-cover select-none" />
                    <div className="absolute top-4 left-4 bg-zinc-950/80 backdrop-blur-md border border-zinc-800 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-[6px] z-10 tracking-wider">{form.title.trim() || "PRODUCT NAME"}</div>
                    <button type="button" onClick={() => setAspectRatio(prev => prev === 'square' ? 'portrait' : 'square')} className="absolute bottom-4 left-4 flex items-center gap-1.5 px-3 py-2 bg-black/75 backdrop-blur-md hover:bg-black/90 border border-zinc-800 rounded-full text-white text-[10px] font-black tracking-wider uppercase shadow-2xl z-20">
                      {aspectRatio === 'square' ? <><Maximize2 className="w-3.5 h-3.5 text-purple-400" /><span>Toggle 4:5</span></> : <><Minimize2 className="w-3.5 h-3.5 text-purple-400" /><span>Toggle 1:1</span></>}
                    </button>
                  </div>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-4 snap-x max-w-sm mx-auto w-full">
                  {imageUrls.map((url, idx) => (
                    <div key={idx} className={cn("relative w-24 h-24 flex-shrink-0 rounded-[20px] overflow-hidden snap-center cursor-pointer transition-all border-2", activeImageIndex === idx ? "border-purple-500 scale-105" : "border-transparent opacity-60 hover:opacity-100")} onClick={() => setActiveImageIndex(idx)}>
                      <img src={url} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                      <button type="button" onClick={e => { e.stopPropagation(); removeImage(idx); }} className="absolute top-1.5 right-1.5 p-1 bg-black/60 hover:bg-red-500 rounded-full text-white transition-colors"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploadingImages || imageUrls.length >= 6} className={cn("w-20 h-20 flex-shrink-0 rounded-[20px] border-2 border-dashed flex flex-col items-center justify-center gap-1.5 transition-all group", isUploadingImages ? "bg-zinc-900 border-zinc-800 cursor-wait" : imageUrls.length >= 6 ? "opacity-30 cursor-not-allowed" : "bg-zinc-950 border-zinc-900 hover:bg-zinc-900 hover:border-purple-500/50")}>
                    {isUploadingImages ? <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" /> : <><Camera className="w-4 h-4 text-zinc-500 group-hover:text-purple-400" /><span className="text-[8px] font-black uppercase tracking-wider text-zinc-500 group-hover:text-purple-400">Add</span></>}
                  </button>
                </div>
              </>
            )}
            <input type="file" ref={fileInputRef} accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
          </section>

          <section className="space-y-8">
            <div className="flex items-center gap-2"><h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.15em]">Step 2: Information</h3><div className="h-px flex-1 bg-zinc-900" /></div>
            <div className="space-y-6">
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Product Name</label><input required type="text" placeholder="Vintage Leather Jacket..." value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-purple-500 transition-all placeholder:text-zinc-700 font-medium" /></div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Description</label><textarea required placeholder="Tell the story of your product..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl px-5 py-4 text-white h-32 resize-none focus:outline-none focus:border-purple-500 transition-all placeholder:text-zinc-700 font-medium" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Price (₹)</label><div className="relative"><span className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">₹</span><input required type="number" min="0" step="0.01" placeholder="0.00" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl pl-10 pr-5 py-4 text-white focus:outline-none focus:border-purple-500 transition-all placeholder:text-zinc-700 font-medium" /></div></div>
                <div><label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Category</label><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-purple-500 transition-all font-medium appearance-none">{["Men's Fashion", "Women's Fashion", "Kids Wear", "Electronics", "Home Decor", "Books & Stationery", "Beauty"].map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
                <div><label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Inventory Count</label><input required type="number" min="1" placeholder="1" value={form.inventoryCount} onChange={e => setForm({ ...form, inventoryCount: e.target.value })} className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-purple-500 transition-all placeholder:text-zinc-700 font-medium" /></div>
              </div>
            </div>
          </section>

          <div className="p-5 bg-purple-500/5 rounded-3xl border border-purple-500/10 flex gap-4 items-start">
            <AlertCircle className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-zinc-400 leading-relaxed font-medium">Good photos and clear descriptions help sell 3x faster.</p>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={loading || isUploadingImages || !form.title || !form.price || imageUrls.length < 1} className={cn("w-full py-5 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-sm transition-all flex items-center justify-center gap-3 shadow-2xl", (loading || isUploadingImages || !form.title || !form.price || imageUrls.length < 1) ? "bg-zinc-900 text-zinc-650 shadow-none border border-zinc-800" : "bg-white text-black hover:scale-[1.01] active:scale-95 cursor-pointer")}>
              {loading ? <span>Sharing...</span> : <><span>Share Product</span><CheckCircle2 className="w-5 h-5" /></>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadProduct;
