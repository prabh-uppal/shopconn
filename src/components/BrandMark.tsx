import React from 'react';
import { cn } from '../lib/utils';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-8 h-8 rounded-[10px]',
  md: 'w-9 h-9 rounded-xl',
  lg: 'w-14 h-14 rounded-2xl',
};

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className }) => {
  return (
    <div
      className={cn(
        'bg-accent text-accent-fg shadow-accent flex items-center justify-center shrink-0 select-none',
        SIZE_MAP[size],
        className,
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        className="w-[62%] h-[62%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M11 11.5V9.5C11 6.73858 13.2386 4.5 16 4.5C18.7614 4.5 21 6.73858 21 9.5V11.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M6.75 11.5H25.25L23.85 25.1C23.7 26.47 22.54 27.5 21.16 27.5H10.84C9.46 27.5 8.3 26.47 8.15 25.1L6.75 11.5Z"
          fill="currentColor"
        />
        <path
          d="M12.2 18.2C12.2 20.3 13.9 22 16 22C18.1 22 19.8 20.3 19.8 18.2"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="12.2" cy="15.8" r="1.15" fill="var(--accent)" />
        <circle cx="19.8" cy="15.8" r="1.15" fill="var(--accent)" />
      </svg>
    </div>
  );
};
