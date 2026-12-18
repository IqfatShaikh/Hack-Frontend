'use client';

import Link from 'next/link';
import { Bell, Menu, Plus } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Badge } from '../ui/Badge.jsx';
import { SearchBar } from '../ui/SearchBar.jsx';

const ROLE_NOTIFICATIONS_HREF = {
  ADMIN: '/admin/notifications',
  LOCALITY_HEAD: '/locality-head/notifications',
  GROUND_TEAM: '/ground-team/notifications',
  CITIZEN: '/citizen/notifications',
};

const ROLE_PROFILE_HREF = {
  ADMIN: '/admin/profile',
  LOCALITY_HEAD: '/locality-head/profile',
  GROUND_TEAM: '/ground-team/profile',
  CITIZEN: '/citizen/profile',
};

const ROLE_PRIMARY_ACTION = {
  CITIZEN: { label: 'Report Issue', href: '/citizen/report-issue' },
  GROUND_TEAM: { label: 'New Inspection', href: '/ground-team/inspection' },
  LOCALITY_HEAD: { label: 'Assign Team', href: '/locality-head/assignments' },
  ADMIN: { label: 'Manage Users', href: '/admin/users' },
};

export function Header({
  title = 'AQUANEX Workspace',
  role = 'CITIZEN',
  userName = 'Sample User',
  unreadCount = 0,
  searchValue = '',
  onSearchChange,
  onOpenMobileMenu,
  rightSlot,
  className = '',
}) {
  const normalizedRole = String(role || 'CITIZEN').toUpperCase();
  const primaryAction = ROLE_PRIMARY_ACTION[normalizedRole] || ROLE_PRIMARY_ACTION.CITIZEN;
  const profileHref = ROLE_PROFILE_HREF[normalizedRole] || '/citizen/profile';
  const initials = String(userName || 'AQ')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#DCEAF7] bg-white/90 px-4 shadow-[0_8px_28px_-14px_rgba(19,64,116,0.18)] backdrop-blur-xl sm:px-6',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0B2545] hover:bg-[#F4F8FC] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate font-display text-base font-semibold tracking-tight text-[#0B2545] sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      {onSearchChange && (
        <div className="hidden w-full max-w-xs md:block lg:max-w-sm">
          <SearchBar
            value={searchValue}
            onChange={onSearchChange}
            placeholder="Search incidents, tankers, sensors..."
          />
        </div>
      )}

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <div className="hidden sm:flex sm:items-center sm:gap-2">{rightSlot}</div>

        <Link
          href={primaryAction.href}
          title={primaryAction.label}
          aria-label={primaryAction.label}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0D9488] text-white shadow-xs transition hover:bg-[#0B2545]"
        >
          <Plus className="h-4 w-4" />
        </Link>

        <Link
          href={ROLE_NOTIFICATIONS_HREF[normalizedRole] || '/citizen/notifications'}
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] text-[#0B2545] transition-colors hover:bg-[#EAF1FF]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="tabular-nums absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        <Badge variant="mint" className="hidden lg:inline-flex">
          {normalizedRole.replace(/_/g, ' ')}
        </Badge>

        <Link
          href={profileHref}
          aria-label={`Open ${normalizedRole.replace(/_/g, ' ')} profile`}
          title={`Open ${normalizedRole.replace(/_/g, ' ')} profile`}
          className="flex items-center gap-2.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1 pl-1.5 pr-3 transition-colors hover:border-[#5B9BD5] hover:bg-[#EAF1FF]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B2545] text-xs font-bold text-white">
            {initials}
          </span>
          <div className="hidden leading-tight md:block">
            <span className="block max-w-[115px] truncate text-xs font-semibold text-[#0B1C30]">
              {userName}
            </span>
            <span className="block text-[10px] text-[#38485D]">
              {normalizedRole.replace(/_/g, ' ')}
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
}
