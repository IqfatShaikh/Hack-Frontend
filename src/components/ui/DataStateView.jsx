'use client';

import { AlertTriangle, Inbox, Lock, RefreshCw, WifiOff } from 'lucide-react';
import { DATA_STATUS } from '../../lib/dataState.js';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';
import { LoadingSkeleton } from './LoadingSkeleton.jsx';

/**
 * Reusable Stitch-themed state presenter handling loading, empty, unauthorized,
 * network failures, and general API errors consistently across data-driven views.
 */
export function DataStateView({
  status,
  error = null,
  loadingVariant = 'card',
  loadingRows = 4,
  emptyTitle = 'No records available',
  emptyDescription = 'There are no items matching the selected criteria.',
  unauthorizedTitle = 'Authentication required',
  unauthorizedDescription = 'Please sign in with an authorized AQUANEX account to view live records.',
  onRetry,
  children,
}) {
  if (status === DATA_STATUS.LOADING) {
    return <LoadingSkeleton variant={loadingVariant} rows={loadingRows} />;
  }

  if (status === DATA_STATUS.UNAUTHORIZED) {
    return (
      <Card className="border-[#B7C8E1] bg-white p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#134074]">
          <Lock className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-base font-bold text-[#0B1C30]">{unauthorizedTitle}</h3>
        <p className="mt-1 text-sm text-[#38485D]">
          {error?.message || unauthorizedDescription}
        </p>
      </Card>
    );
  }

  if (status === DATA_STATUS.NETWORK_ERROR) {
    return (
      <Card className="border-[#F59E0B]/40 bg-white p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
          <WifiOff className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-base font-bold text-[#0B1C30]">Connection issue</h3>
        <p className="mt-1 text-sm text-[#38485D]">
          {error?.message || 'Unable to reach the AQUANEX backend right now.'}
        </p>
        {onRetry && (
          <div className="mt-4">
            <Button size="sm" variant="secondary" onClick={onRetry}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}
      </Card>
    );
  }

  if (status === DATA_STATUS.ERROR) {
    return (
      <Card className="border-[#DC2626]/35 bg-white p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-base font-bold text-[#0B1C30]">Unable to load data</h3>
        <p className="mt-1 text-sm text-[#38485D]">
          {error?.message || 'An unexpected API error occurred.'}
        </p>
        {onRetry && (
          <div className="mt-4">
            <Button size="sm" variant="secondary" onClick={onRetry}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Try again
            </Button>
          </div>
        )}
      </Card>
    );
  }

  if (status === DATA_STATUS.EMPTY) {
    return (
      <Card className="border-[#B7C8E1] bg-white p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F8FC] text-[#38485D]">
          <Inbox className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-base font-bold text-[#0B1C30]">{emptyTitle}</h3>
        <p className="mt-1 text-sm text-[#38485D]">{emptyDescription}</p>
      </Card>
    );
  }

  return children ?? null;
}
