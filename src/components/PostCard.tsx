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
    const diffX = Math.abs(e.targetTouches[0].clientX - touchStartX);
    Math.abs(e.targetTouches[0].clientY - touchStartY);
    if (diffX > 15) setTouchMoved(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartX || !touchStartY) return;
    const diffX = e.changedTouches[0].clientX - touchStartX;
    const diffY = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX < 0 && currentImageIndex < product.imageUrls.length - 1) {
        setCurrentImageIndex((prev) => prev + 1);
      } else if (diffX > 0 && currentImageIndex > 0) {
        setCurrentImageIndex((prev) => prev - 1);
      }
    }
  };

  const [isSaved, setIsSaved] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);

  const [sellerName, setSellerName] = useState(product.sellerName || 'anonymous');
  const [sellerPhoto, setSellerPhoto] = useState(product.sellerPhoto || '');
  const [sellerUsername, setSellerUsername] = useState((product as any).sellerUsername || '');

  useEffect(() => {
    const sellerProfile = getProfile(product.sellerId);
    if (sellerProfile) {
      setSellerName(sellerProfile.displayName || product.sellerName || 'anonymous');
      setSellerPhoto(sellerProfile.photoURL || product.sellerPhoto || '');
      setSellerUsername(sellerProfile.username || '');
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
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface border-b border-line-subtle pb-5 relative"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <Link
          to={`/seller/${product.sellerId}`}
          state={{
            displayName: sellerName,
            photoURL: sellerPhoto,
            username: sellerUsername,
          }}
          className="flex items-center gap-3 group"
        >
          <div className="w-9 h-9 rounded-full bg-subtle border border-line-subtle overflow-hidden flex items-center justify-center flex-shrink-0">
            {sellerPhoto ? (
              <img src={sellerPhoto} alt={sellerName} className="w-full h-full object-cover" />
            ) : (
              <User className="text-ink-muted w-[18px] h-[18px]" />
            )}
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold text-ink group-hover:text-accent-text transition-colors">
              {sellerName}
            </span>
            {sellerUsername && (
              <span className="text-[11px] text-ink-muted font-medium">@{sellerUsername}</span>
            )}
          </div>
        </Link>
        <button
          aria-label="More options"
          className="text-ink-muted hover:text-ink p-1 rounded-full hover:bg-subtle transition-colors cursor-pointer"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>

      {/* Media Carousel */}
      <div
        className={cn(
          'relative bg-subtle overflow-hidden group select-none touch-pan-y',
          product.aspectRatio === 'portrait' ? 'aspect-[4/5]' : 'aspect-square',
        )}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-300 h-full"
          style={{ transform: `translateX(-${currentImageIndex * 100}%)` }}
        >
          {product.imageUrls.map((url, i) => (
            <img
              key={i}
              src={url}
              alt={`${product.title} ${i + 1}`}
              className="w-full h-full object-cover flex-shrink-0"
              referrerPolicy="no-referrer"
            />
          ))}
        </div>

        {product.imageUrls.length > 1 && (
          <div className="absolute bottom-3.5 left-0 right-0 flex justify-center gap-1.5 px-4 pointer-events-none">
            {product.imageUrls.map((_, i) => (
              <div
                key={i}
                className={cn(
                  'h-1.5 rounded-full transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-300',
                  currentImageIndex === i ? 'bg-scrim-fg w-4' : 'bg-scrim-fg/45 w-1.5',
                )}
              />
            ))}
          </div>
        )}

        <div className="absolute top-3.5 left-3.5 bg-scrim backdrop-blur-md text-scrim-fg text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-sm z-10">
          {product.title}
        </div>

        {product.imageUrls.length > 1 && (
          <>
            {currentImageIndex > 0 && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentImageIndex((i) => i - 1);
                }}
                aria-label="Previous image"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-scrim text-scrim-fg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
              >
                <span className="text-lg leading-none">‹</span>
              </button>
            )}
            {currentImageIndex < product.imageUrls.length - 1 && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentImageIndex((i) => i + 1);
                }}
                aria-label="Next image"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-scrim text-scrim-fg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
              >
                <span className="text-lg leading-none">›</span>
              </button>
            )}
          </>
        )}

        <div className="absolute bottom-3 right-3 bg-scrim backdrop-blur-md text-scrim-fg text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded select-none pointer-events-none z-10">
          {product.category}
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleLike}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer tabular-nums',
                isLiked
                  ? 'bg-accent-soft text-accent-text'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink',
              )}
              title={isLiked ? 'Unlike' : 'Like'}
            >
              <Heart className={cn('w-[18px] h-[18px] transition-transform', isLiked && 'fill-accent text-accent scale-110')} />
              <span>{totalLikes}</span>
            </button>

            <button
              onClick={() => setShowComments((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold text-ink-secondary hover:bg-subtle hover:text-ink transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer tabular-nums"
              title="Comments"
            >
              <MessageCircle className="w-[18px] h-[18px]" />
              <span>{postComments.length}</span>
            </button>

            <button
              onClick={handleSaveToggle}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                isSaved ? 'bg-subtle text-ink' : 'text-ink-secondary hover:bg-subtle hover:text-ink',
              )}
              title={isSaved ? 'Saved' : 'Save item'}
            >
              <Bookmark className={cn('w-[18px] h-[18px]', isSaved && 'fill-ink text-ink')} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              onClick={handleShareProduct}
              className="p-1.5 rounded-full text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
              title="Share"
              aria-label="Share product"
            >
              <Share2 className="w-[18px] h-[18px]" />
            </button>
          </div>

          <div className="px-3 py-1 rounded-full bg-accent-soft border border-accent-border/70">
            <span className="text-sm font-extrabold text-accent-text tabular-nums">
              {formatCurrency(product.price)}
            </span>
          </div>
        </div>

        <AnimatePresence>
          {showShareToast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-2.5 text-xs text-success-text bg-success-soft border border-success-border py-1.5 px-3 rounded-xl flex items-center justify-center gap-1.5 font-medium"
            >
              <Check className="w-3.5 h-3.5" />
              Product link copied to clipboard
            </motion.div>
          )}
        </AnimatePresence>

        {/* Caption */}
        <div className="mt-3 space-y-1">
          <p className="text-sm">
            <span className="font-bold text-ink mr-2">{sellerName}</span>
            <span className="text-ink-secondary font-semibold">{product.title}</span>
          </p>
          {product.description &&
            (() => {
              const hasMore = product.description.includes('\n') || product.description.length > 80;
              if (!hasMore) {
                return (
                  <p className="text-sm text-ink-secondary leading-relaxed">{product.description}</p>
                );
              }
              if (isExpanded) {
                return (
                  <div className="text-sm text-ink-secondary leading-relaxed">
                    <p className="whitespace-pre-wrap">{product.description}</p>
                    <button
                      onClick={() => setIsExpanded(false)}
                      className="text-xs text-accent-text font-semibold mt-1 inline-block cursor-pointer"
                    >
                      Show less
                    </button>
                  </div>
                );
              }
              const firstLine = product.description.split('\n')[0];
              const truncated = firstLine.length > 80 ? firstLine.substring(0, 80) : firstLine;
              return (
                <p className="text-sm text-ink-secondary leading-relaxed">
                  <span>{truncated}</span>
                  <button
                    onClick={() => setIsExpanded(true)}
                    className="text-ink-muted hover:text-ink font-semibold ml-1 inline cursor-pointer"
                  >
                    ...more
                  </button>
                </p>
              );
            })()}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="w-full mt-4 bg-cta hover:bg-cta-hover text-cta-fg py-2.5 rounded-full font-semibold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-[0.99] flex items-center justify-center"
        >
          Shop product
        </Link>

        {/* Comments Panel */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3.5 pt-3.5 border-t border-line-subtle space-y-2.5 overflow-hidden"
            >
              {postComments.length > 0 ? (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {postComments.map((c) => (
                    <div key={c.id} className="text-xs flex items-start gap-2">
                      <span className="font-bold text-ink shrink-0">
                        {c.authorUsername ? `@${c.authorUsername}` : c.authorName}
                      </span>
                      <span className="text-ink-secondary break-words">{c.content}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">No comments yet. Start the conversation.</p>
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
                  placeholder={isAuthenticated ? 'Add a comment…' : 'Sign in to comment…'}
                  enterKeyHint="send"
                  autoComplete="off"
                  className="flex-1 bg-subtle border border-line rounded-full px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:bg-surface focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none"
                />
                <button
                  type="submit"
                  className="p-2 rounded-full bg-accent hover:bg-accent-hover text-accent-fg transition-colors cursor-pointer"
                  aria-label="Post comment"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
};

export default PostCard;
