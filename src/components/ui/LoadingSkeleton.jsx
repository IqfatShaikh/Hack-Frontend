import { cn } from '../../lib/cn.js';

function SkeletonBar({ className = '' }) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-[#EAF1FF]', className)}
      aria-hidden="true"
    />
  );
}

export function LoadingSkeleton({ variant = 'card', rows = 4, className = '' }) {
  if (variant === 'table') {
    return (
      <div
        role="status"
        aria-label="Loading table"
        className={cn(
          'space-y-3 rounded-xl border border-[#B7C8E1] bg-white p-5',
          className
        )}
      >
        <SkeletonBar className="h-5 w-44" />
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonBar key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'chart' || variant === 'map') {
    return (
      <div
        role="status"
        aria-label={`Loading ${variant}`}
        className={cn(
          'space-y-3 rounded-xl border border-[#B7C8E1] bg-white p-5',
          className
        )}
      >
        <SkeletonBar className="h-5 w-40" />
        <SkeletonBar className="h-3 w-60" />
        <SkeletonBar className="mt-2 h-56 w-full rounded-xl" />
      </div>
    );
  }

  if (variant === 'text') {
    return (
      <div role="status" aria-label="Loading text" className={cn('space-y-2', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonBar key={i} className={i === rows - 1 ? 'h-4 w-2/3' : 'h-4 w-full'} />
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Loading card"
      className={cn(
        'space-y-3 rounded-xl border border-[#B7C8E1] bg-white p-5',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <SkeletonBar className="h-4 w-28" />
        <SkeletonBar className="h-9 w-9 rounded-lg" />
      </div>
      <SkeletonBar className="h-8 w-24" />
      <SkeletonBar className="h-3 w-36" />
    </div>
  );
}
