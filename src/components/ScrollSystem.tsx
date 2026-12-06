import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Global cache for maintaining scroll positions of routes/pages in-memory
const scrollRegistry: Record<string, number> = {};

export function useScrollSystem(customKey?: string) {
  const location = useLocation();
  const currentKey = customKey ?? (location.pathname + location.search);

  useEffect(() => {
    // Disable default browser scroll restoration on initial application mount
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    // Record scroll position on scroll
    const handleScroll = () => {
      scrollRegistry[currentKey] = window.scrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    // Restore scroll
    const targetScrollY = scrollRegistry[currentKey] || 0;
    
    // Scroll immediately
    window.scrollTo(0, targetScrollY);

    // Schedule safe, non-cyclic delayed restores to let async React rendering complete
    const t1 = setTimeout(() => {
      window.scrollTo(0, targetScrollY);
    }, 50);

    const t2 = setTimeout(() => {
      window.scrollTo(0, targetScrollY);
    }, 150);

    const t3 = setTimeout(() => {
      window.scrollTo(0, targetScrollY);
    }, 350);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [currentKey]);
}
