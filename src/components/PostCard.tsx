import React, { useState, useEffect } from 'react';
import {
  Share2,
  Bookmark,
  MoreHorizontal,
  User,
  Check,
  Heart,
  MessageCircle,
  Send,
} from 'lucide-react';
import { useAtom } from 'jotai';
import { getWishlist, toggleWishlist, getProfile } from '../lib/store';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn, formatCurrency } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { postCommentsMapAtom, postLikesMapAtom } from '../store';

interface PostCardProps {
  product: {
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
    aspectRatio?: 'square' | 'portrait';
  };
}

const PostCard: React.FC<PostCardProps> = ({ product }) => {
  const { user, profile, isAuthenticated, requireAuthAction } = useAuth();
  const [likesMap, setLikesMap] = useAtom(postLikesMapAtom);
  const [commentsMap, setCommentsMap] = useAtom(postCommentsMapAtom);
  const [showComments, setShowComments] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  // Swipe States
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [, setTouchMoved] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX);
    setTouchStartY(e.targetTouches[0].clientY);
    setTouchMoved(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartX || !touchStartY) return;
    const currentX = e.targetTouches[0].clientX;
    const currentY = e.targetTouches[0].clientY;
    const diffX = Math.abs(currentX - touchStartX);
    Math.abs(currentY - touchStartY);

    if (diffX > 15) {
      setTouchMoved(true);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartX || !touchStartY) return;
    const currentX = e.changedTouches[0].clientX;
    const currentY = e.changedTouches[0].clientY;
    const diffX = currentX - touchStartX;
    const diffY = currentY - touchStartY;

    const minSwipeDistance = 40;

    if (Math.abs(diffX) > minSwipeDistance && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX < 0) {
        if (currentImageIndex < product.imageUrls.length - 1) {
          setCurrentImageIndex((prev) => prev + 1);
        }
      } else {
        if (currentImageIndex > 0) {
          setCurrentImageIndex((prev) => prev - 1);
        }
      }
    }
    // Retain touchMoved status for the link click intercept, reset in next render or tick
  };

  // Saved State
  const [isSaved, setIsSaved] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);

  // Real-time Seller/Shop info states
  const [sellerName, setSellerName] = useState(product.sellerName || 'anonymous');
  const [sellerPhoto, setSellerPhoto] = useState(product.sellerPhoto || '');
  const [sellerUsername, setSellerUsername] = useState((product as any).sellerUsername || '');

  useEffect(() => {
    const profile = getProfile(product.sellerId);
    if (profile) {
      setSellerName(profile.displayName || product.sellerName || 'anonymous');
      setSellerPhoto(profile.photoURL || product.sellerPhoto || '');
      setSellerUsername(profile.username || '');
    } else {
      if (product.sellerName) setSellerName(product.sellerName);
      if (product.sellerPhoto) setSellerPhoto(product.sellerPhoto);
    }
  }, [product.sellerId]);

  useEffect(() => {
    if (!user || user.isLocalGuest) {
      setIsSaved(false);
      return;
    }
    setIsSaved(getWishlist(user.uid).includes(product.id));
  }, [user, product.id]);

  const handleSaveToggle = () => {
    requireAuthAction('Sign in to save items to your wishlist.', () => {
      if (!user) return;
      const saved = toggleWishlist(user.uid, product.id);
      setIsSaved(saved);
    });
  };

  const userLikedIds = user && isAuthenticated ? (likesMap[user.uid] ?? []) : [];
  const isLiked = userLikedIds.includes(product.id);
  const totalLikes = Object.values(likesMap).filter((ids) => ids.includes(product.id)).length;
  const postComments = commentsMap[product.id] ?? [];

  const handleToggleLike = () => {
    requireAuthAction('Sign in or register to like posts.', () => {
      if (!user) return;
      setLikesMap((prev) => {
        const current = prev[user.uid] ?? [];
        const next = current.includes(product.id)
          ? current.filter((id) => id !== product.id)
          : [...current, product.id];
        return { ...prev, [user.uid]: next };
      });
    });
  };

  const handleOpenComments = () => {
    setShowComments((prev) => !prev);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    requireAuthAction('Sign in or register to comment on posts.', () => {
      if (!user || !commentInput.trim()) return;
      const newComment = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        postId: product.id,
        userId: user.uid,
        authorName: profile?.displayName || user.displayName,
        authorUsername: profile?.username || undefined,
        authorAvatar: profile?.avatarUrl || user.photoURL || undefined,
        content: commentInput.trim(),
        createdAt: new Date().toISOString(),
      };
      setCommentsMap((prev) => ({
        ...prev,
        [product.id]: [...(prev[product.id] ?? []), newComment],
      }));
      setCommentInput('');
    });
  };

  // Handle Share Copy URL
  const handleShareProduct = async () => {
    const shareUrl = `${window.location.origin}/product/${product.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          text: product.description,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setShowShareToast(true);
        setTimeout(() => setShowShareToast(false), 2400);
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-black border-b border-zinc-900 pb-5 relative"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3">
        <Link
          to={`/seller/${product.sellerId}`}
          state={{
            displayName: sellerName,
            photoURL: sellerPhoto,
            username: sellerUsername,
          }}
          className="flex items-center space-x-3"
        >
          <div className="w-9 h-9 rounded-full bg-zinc-900 overflow-hidden flex items-center justify-center flex-shrink-0">
            {sellerPhoto ? (
              <img src={sellerPhoto} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="text-zinc-500 w-[18px] h-[18px]" />
            )}
          </div>
          <span className="text-sm font-bold text-white">{sellerName}</span>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white hover:text-zinc-300 transition-colors">
              {sellerName}
            </span>
            {sellerUsername && (
              <span className="text-[11px] text-purple-400 font-semibold tracking-wide">
                @{sellerUsername}
              </span>
            )}
          </div>
        </Link>
        <button className="text-zinc-400">
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>

      {/* Image Content */}
      <div
        className={cn(
          'relative bg-zinc-900 overflow-hidden group select-none transition-all',
          product.aspectRatio === 'portrait' ? 'aspect-[4/5]' : 'aspect-square',
        )}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="block h-full cursor-default">
          <div
            className="flex transition-transform duration-300 h-full"
            style={{ transform: `translateX(-${currentImageIndex * 100}%)` }}
          >
            {product.imageUrls.map((url, i) => (
              <img
                key={i}
                src={url}
                alt=""
                className="w-full h-full object-cover flex-shrink-0"
                referrerPolicy="no-referrer"
              />
            ))}
          </div>
        </div>

        {product.imageUrls.length > 1 && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-1.5 px-4 pointer-events-none">
            {product.imageUrls.map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-1.5 h-1.5 rounded-full transition-all duration-300',
                  currentImageIndex === i ? 'bg-purple-500 w-3' : 'bg-white/40',
                )}
              />
            ))}
          </div>
        )}

        {/* Product Name Overlay Badge (Top Left Corner of Photo) */}
        <div className="absolute top-4 left-4 bg-zinc-950/80 backdrop-blur-md border border-zinc-800 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.5)] z-10 tracking-wider">
          {product.title}
        </div>

        {/* Carousel controls (visible on hover) */}
        {product.imageUrls.length > 1 && (
          <>
            {currentImageIndex > 0 && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentImageIndex((i) => i - 1);
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <span className="text-white text-lg">‹</span>
              </button>
            )}
            {currentImageIndex < product.imageUrls.length - 1 && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentImageIndex((i) => i + 1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <span className="text-white text-lg">›</span>
              </button>
            )}
          </>
        )}

        {/* Product Category Badge Overlay (Bottom Right Corner of Photo) */}
        <div className="absolute bottom-3 right-3 bg-black/65 backdrop-blur-md border border-zinc-800/80 text-[8px] text-purple-300 font-extrabold tracking-wider px-1.5 py-0.5 rounded uppercase select-none pointer-events-none z-10">
          {product.category}
        </div>
      </div>

      {/* Actions */}
      <div className="px-3 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {/* Like Button */}
            <button
              onClick={handleToggleLike}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all cursor-pointer"
              title={isLiked ? 'Unlike' : 'Like'}
            >
              <Heart
                className={cn(
                  'w-4 h-4 transition-all',
                  isLiked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-zinc-400',
                )}
              />
              <span>{totalLikes}</span>
            </button>
            {/* Comment Button */}
            <button
              onClick={handleOpenComments}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all cursor-pointer"
              title="Comments"
            >
              <MessageCircle className="w-4 h-4 text-zinc-400" />
              <span>{postComments.length}</span>
            </button>
            {/* Save Button */}
            <button
              onClick={handleSaveToggle}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all cursor-pointer"
              title={isSaved ? 'Saved' : 'Save item'}
            >
              <Bookmark
                className={cn(
                  'w-4 h-4 transition-all',
                  isSaved ? 'fill-purple-400 text-purple-400' : 'text-zinc-400',
                )}
              />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            {/* Share2 Icon */}
            <button
              onClick={handleShareProduct}
              className="p-1.5 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-white transition-all cursor-pointer"
              title="Share"
            >
              <Share2 className="w-4.5 h-4.5" />
            </button>
          </div>
          <div className="flex items-center space-x-3">
            <div className="bg-zinc-900 px-3 py-1.5 rounded-lg border border-[#8f57ff]">
              <span className="text-sm font-black text-white">{formatCurrency(product.price)}</span>
            </div>
          </div>
        </div>

        {/* Toast Notification for Share */}
        <AnimatePresence>
          {showShareToast && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-2 text-xs text-purple-500 bg-purple-500/10 border border-purple-500/20 py-1.5 px-3 rounded-lg flex items-center justify-center gap-2"
            >
              <Check className="w-3.5 h-3.5" />
              Product link copied to clipboard!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Caption */}
        <div className="mt-2.5 space-y-1">
          <p className="text-sm">
            <span className="font-bold text-white mr-2">{sellerName}</span>
            <span className="text-zinc-300 font-bold">{product.title}</span>
          </p>
          {product.description &&
            (() => {
              const hasMore = product.description.includes('\n') || product.description.length > 40;
              if (!hasMore) {
                return (
                  <p className="text-sm text-zinc-400 leading-relaxed">{product.description}</p>
                );
              }

              if (isExpanded) {
                return (
                  <div className="text-sm text-zinc-400 leading-relaxed">
                    <p className="whitespace-pre-wrap">{product.description}</p>
                    <button
                      onClick={() => setIsExpanded(false)}
                      className="text-xs text-purple-400 hover:text-purple-300 font-bold mt-1 inline-block"
                    >
                      Less
                    </button>
                  </div>
                );
              }

              const firstLine = product.description.split('\n')[0];
              const truncated = firstLine.length > 40 ? firstLine.substring(0, 40) : firstLine;

              return (
                <p className="text-sm text-zinc-400 leading-relaxed">
                  <span>{truncated}</span>
                  <button
                    onClick={() => setIsExpanded(true)}
                    className="text-purple-400 hover:text-purple-300 font-bold ml-1 inline"
                  >
                    ...more
                  </button>
                </p>
              );
            })()}
        </div>

        {/* Buy Button Overlay for Feed */}
        <Link
          to={`/product/${product.id}`}
          className="w-full mt-4 bg-white text-black py-2.5 rounded-lg font-bold text-sm hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2"
        >
          Open
        </Link>

        {/* Comments Panel */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 pt-3 border-t border-zinc-900 space-y-2.5 overflow-hidden"
            >
              {postComments.length > 0 ? (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {postComments.map((c) => (
                    <div key={c.id} className="text-xs flex items-start gap-2">
                      <span className="font-bold text-white shrink-0">
                        {c.authorUsername ? `@${c.authorUsername}` : c.authorName}
                      </span>
                      <span className="text-zinc-300 break-words">{c.content}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">No comments yet. Be the first to comment!</p>
              )}

              <form onSubmit={handleAddComment} className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onFocus={() => {
                    if (!isAuthenticated) {
                      requireAuthAction('Sign in or register to comment on posts.', () => {});
                    }
                  }}
                  placeholder={isAuthenticated ? 'Add a comment...' : 'Sign in to comment...'}
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer"
                  aria-label="Post comment"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default PostCard;
