import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { resolveStoreImageUrl } from '../data/initialCatalog';

interface StoreImageProps {
  imageUrl: string;
  alt: string;
  className?: string;
}

export const StoreImage: React.FC<StoreImageProps> = ({ imageUrl, alt, className = '' }) => {
  const [hasError, setHasError] = useState(false);
  const resolved = resolveStoreImageUrl(imageUrl);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EDE4D5] text-[#6A5243] p-4 text-center ${className}`}
      >
        <Sparkles className="w-6 h-6 text-[#A37E3B] mb-2" />
        <span className="text-xs font-medium tracking-wide uppercase">Dorah Fashions Atelier</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
};
