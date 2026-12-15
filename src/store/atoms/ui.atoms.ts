import { atom } from 'jotai';

export type FeedTab = 'all' | 'posts' | 'reels';

export const activeFeedTabAtom = atom<FeedTab>('all');

export const searchQueryAtom = atom<string>('');

export const selectedShopIdAtom = atom<string | null>(null);
