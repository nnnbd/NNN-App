import {useState} from 'react';
import {Package} from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  scale?: number;
}

export function ProductImage({src, alt, className = '', objectPosition, scale}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-neutral-200 text-neutral-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-6 w-6 mb-1.5 opacity-60" />
        <span className="text-xs font-medium px-3 text-center truncate max-w-full">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{
        objectPosition: objectPosition || undefined,
        transform: scale && scale !== 1 ? `scale(${scale})` : undefined,
      }}
      className={`object-cover ${className}`}
    />
  );
}
