import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  title?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  title,
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECECE8] dark:bg-[#1E1E1B] text-[#6B6B65] dark:text-[#9E9E95] select-none p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Coffee className="w-7 h-7 mb-2 opacity-60 stroke-[1.5]" />
        {title && (
          <span className="font-display text-lg font-semibold text-[#141413] dark:text-[#F4F4F0] leading-snug">
            {title}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
