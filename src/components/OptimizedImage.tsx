import { useCallback, useState } from 'react';
import { optimizeEspnAssetUrl } from '../utils/imageUrl';

interface OptimizedImageProps {
  src: string | null | undefined;
  alt: string;
  size: number;
  imgClassName: string;
  fallbackClassName: string;
  fallbackText: string;
  eager?: boolean;
}

type LoadStage = 'optimized' | 'raw' | 'failed';

export function OptimizedImage({
  src,
  alt,
  size,
  imgClassName,
  fallbackClassName,
  fallbackText,
  eager = false,
}: OptimizedImageProps) {
  const rawSrc = src?.trim() || null;
  const optimizedSrc = optimizeEspnAssetUrl(rawSrc, Math.max(48, size * 2));
  const hasOptimizedVariant = Boolean(optimizedSrc && rawSrc && optimizedSrc !== rawSrc);

  const [stage, setStage] = useState<LoadStage>(
    !rawSrc ? 'failed' : hasOptimizedVariant ? 'optimized' : 'raw'
  );
  const [loaded, setLoaded] = useState(false);

  const activeSrc =
    stage === 'optimized' ? optimizedSrc : stage === 'raw' ? rawSrc : null;

  const imgRefCallback = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  if (!activeSrc || stage === 'failed') {
    return (
      <span className={fallbackClassName} aria-hidden="true">
        {fallbackText}
      </span>
    );
  }

  const handleError = () => {
    if (stage === 'optimized' && rawSrc && rawSrc !== optimizedSrc) {
      setLoaded(false);
      setStage('raw');
    } else {
      setStage('failed');
    }
  };

  return (
    <span
      className="crest-slot"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {!loaded && <span className="crest-skeleton skeleton-shimmer" aria-hidden="true" />}
      <img
        ref={imgRefCallback}
        src={activeSrc}
        alt={alt}
        width={size}
        height={size}
        className={`${imgClassName} crest-img ${loaded ? 'is-loaded' : ''}`}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'low'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={handleError}
      />
    </span>
  );
}
