'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../animations/gsapConfig.js';

/**
 * Scroll-safe background video layer for authentic water footage.
 * Supports delayed splash seek trimming, reduced-motion pause/fallback poster,
 * pointer isolation so page scrolling is never hijacked, and clean loading/error states.
 */
export function RealWaterVideoBackdrop({
  src,
  poster,
  startTimeSeconds = 0,
  endTimeSeconds = null,
  className = '',
  overlayClassName = '',
}) {
  const videoRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setReducedMotion(prefersReducedMotion());
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || !src) {
      return undefined;
    }

    const handleLoadedMetadata = () => {
      if (startTimeSeconds > 0 && Number.isFinite(video.duration)) {
        video.currentTime = Math.min(startTimeSeconds, Math.max(0, video.duration - 0.5));
      }
      setVideoReady(true);
      video.play().catch(() => {});
    };

    const handleTimeUpdate = () => {
      if (
        endTimeSeconds !== null &&
        Number.isFinite(video.currentTime) &&
        video.currentTime >= endTimeSeconds
      ) {
        video.currentTime = startTimeSeconds;
      }
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [endTimeSeconds, reducedMotion, src, startTimeSeconds]);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {poster && (
        <img
          src={poster}
          alt=""
          className={`h-full w-full object-cover transition-opacity duration-700 ${
            videoReady && !reducedMotion && !videoFailed ? 'opacity-20' : 'opacity-100'
          }`}
        />
      )}

      {src && !reducedMotion && !videoFailed && (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          autoPlay
          muted
          loop={endTimeSeconds === null}
          playsInline
          preload="metadata"
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {overlayClassName && <div className={`absolute inset-0 ${overlayClassName}`} />}
    </div>
  );
}
