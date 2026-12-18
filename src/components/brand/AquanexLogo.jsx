'use client';

import { useId, useState } from 'react';

/**
 * Official AQUANEX diamond-framed 3D cyan-cobalt water droplet emblem.
 * Uses unique gradient/clip IDs per instance so multiple emblems on one page render cleanly.
 */
export function AquanexMark({ className = 'h-6 w-6' }) {
  const uid = useId().replace(/:/g, '');
  const frameId = `aqx-frame-${uid}`;
  const baseId = `aqx-base-${uid}`;
  const highId = `aqx-high-${uid}`;
  const deepId = `aqx-deep-${uid}`;
  const clipId = `aqx-clip-${uid}`;

  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={frameId} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="50%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={baseId} x1="32" y1="14" x2="32" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#004E98" />
        </linearGradient>
        <linearGradient id={highId} x1="21" y1="16" x2="31" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F7FF" />
          <stop offset="65%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id={deepId} x1="24" y1="31" x2="45" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0369A1" />
          <stop offset="100%" stopColor="#082F6E" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M32 14.5C32 14.5 44.5 27.6 44.5 36.2C44.5 43.1 38.9 48.5 32 48.5C25.1 48.5 19.5 43.1 19.5 36.2C19.5 27.6 32 14.5 32 14.5Z" />
        </clipPath>
      </defs>

      {/* Open Diamond Frame */}
      <path
        d="M11 30L32 9L53 30"
        stroke={`url(#${frameId})`}
        strokeWidth="3.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M23.5 49L32 57.5L40.5 49"
        stroke={`url(#${frameId})`}
        strokeWidth="3.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Layered 3D Water Droplet */}
      <g clipPath={`url(#${clipId})`}>
        <path
          d="M32 14.5C32 14.5 44.5 27.6 44.5 36.2C44.5 43.1 38.9 48.5 32 48.5C25.1 48.5 19.5 43.1 19.5 36.2C19.5 27.6 32 14.5 32 14.5Z"
          fill={`url(#${baseId})`}
        />
        <path
          d="M18 35C22 28.5 27.5 25 32.5 15L22 14L17 30Z"
          fill={`url(#${highId})`}
        />
        <path
          d="M22.5 48C22 39 29 36.5 35.5 34C40.5 32 44 28 45.5 25V49H22.5Z"
          fill={`url(#${deepId})`}
          fillOpacity="0.72"
        />
        <path
          d="M19.5 37C23.5 33 27.5 28.5 32 14.5C29.5 25.5 26.5 32.5 23.8 41.5C22.2 46.5 19.5 41 19.5 37Z"
          fill="#BAE6FD"
          fillOpacity="0.75"
        />
      </g>
    </svg>
  );
}

/**
 * Official AQUANEX logo mark + geometric wordmark used across navbars, headers, sidebars & footers.
 */
export function AquanexLogo({
  src = '',
  variant = 'dark', // 'dark' | 'light'
  subtitle = '',
  compact = false,
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showCustomImg = Boolean(src && !imgFailed);
  const isLight = variant === 'light';

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {showCustomImg ? (
        <img
          src={src}
          alt="AQUANEX"
          onError={() => setImgFailed(true)}
          className="h-9 w-9 shrink-0 rounded-xl object-contain"
        />
      ) : (
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-[#040B1A] ${
            isLight
              ? 'border-[#38BDF8]/45 shadow-[0_0_20px_rgba(14,165,233,0.3)]'
              : 'border-[#0B2545]/20 shadow-[0_6px_14px_-6px_rgba(11,37,69,0.45)]'
          }`}
        >
          <AquanexMark className="h-7 w-7" />
        </span>
      )}

      {!compact && (
        <span className="leading-tight">
          <span
            className={`block font-display text-base font-extrabold tracking-[0.14em] ${
              isLight ? 'text-white' : 'text-[#0B2545]'
            }`}
          >
            AQUANEX
          </span>
          {subtitle && (
            <span
              className={`block text-[10px] font-semibold tracking-[0.12em] ${
                isLight ? 'text-[#DCEAF7]/75' : 'text-[#38485D]'
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
