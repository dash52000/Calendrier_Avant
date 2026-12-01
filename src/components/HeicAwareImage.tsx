import {Sparkles} from 'lucide-react';
import React, {useEffect, useState} from 'react';

const convertedHeicCache = new Map<string, string>();
const pendingHeicConversions = new Map<string, Promise<string>>();

function isLikelyNativeHeicBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // Safari sur iOS/macOS décode nativement le format HEIC dans <img>
  const isSafari = /safari/i.test(ua) && !/chrome|crios|fxios|android|edg/i.test(ua);
  return isSafari;
}

async function convertHeicUrlToJpeg(src: string): Promise<string> {
  const cached = convertedHeicCache.get(src);
  if (cached) return cached;

  const existingPromise = pendingHeicConversions.get(src);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const response = await fetch(src);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const rawBlob = await response.blob();
    const {default: heic2any} = await import('heic2any');
    const converted = await heic2any({
      blob: rawBlob,
      toType: 'image/jpeg',
      quality: 0.88,
    });
    const outputBlob = Array.isArray(converted) ? converted[0] : converted;
    const objectUrl = URL.createObjectURL(outputBlob);
    convertedHeicCache.set(src, objectUrl);
    return objectUrl;
  })();

  pendingHeicConversions.set(src, task);
  try {
    return await task;
  } finally {
    pendingHeicConversions.delete(src);
  }
}

interface HeicAwareImageProps {
  src: string;
  alt: string;
  isHeic?: boolean;
  className?: string;
  onError?: () => void;
}

export const HeicAwareImage: React.FC<HeicAwareImageProps> = ({
  src,
  alt,
  isHeic = false,
  className = '',
  onError,
}) => {
  const shouldPreConvert = isHeic && !isLikelyNativeHeicBrowser();
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (!isHeic) return src;
    if (convertedHeicCache.has(src)) return convertedHeicCache.get(src) ?? src;
    return shouldPreConvert ? null : src;
  });
  const [converting, setConverting] = useState<boolean>(
    shouldPreConvert && !convertedHeicCache.has(src)
  );
  const [triedFallback, setTriedFallback] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    if (!isHeic) {
      setResolvedSrc(src);
      setConverting(false);
      setTriedFallback(false);
      return;
    }

    const cached = convertedHeicCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      setConverting(false);
      setTriedFallback(true);
      return;
    }

    if (!shouldPreConvert) {
      setResolvedSrc(src);
      setConverting(false);
      setTriedFallback(false);
      return;
    }

    setResolvedSrc(null);
    setConverting(true);
    setTriedFallback(true);

    convertHeicUrlToJpeg(src)
      .then((jpegUrl) => {
        if (cancelled) return;
        setResolvedSrc(jpegUrl);
        setConverting(false);
      })
      .catch(() => {
        if (cancelled) return;
        setConverting(false);
        onError?.();
      });

    return () => {
      cancelled = true;
    };
  }, [src, isHeic, shouldPreConvert, onError]);

  const handleImgError = () => {
    if (isHeic && !triedFallback) {
      setTriedFallback(true);
      setConverting(true);
      convertHeicUrlToJpeg(src)
        .then((jpegUrl) => {
          setResolvedSrc(jpegUrl);
          setConverting(false);
        })
        .catch(() => {
          setConverting(false);
          onError?.();
        });
      return;
    }
    onError?.();
  };

  if (converting || !resolvedSrc) {
    return (
      <div className="flex h-48 w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#10241C] to-[#081510] p-4 text-center text-xs text-[#CBDAD3]">
        <Sparkles className="h-5 w-5 animate-pulse text-[#E5A95C]" aria-hidden="true" />
        <span>Chargement de la photo iPhone...</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleImgError}
      className={className}
    />
  );
};
