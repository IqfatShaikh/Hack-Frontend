'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, Droplets, Mic, Plus } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { getNavigationForRole } from '../../lib/navigationConfig.js';
import { AquanexMark } from '../brand/AquanexLogo.jsx';
import { Badge } from '../ui/Badge.jsx';

const ROLE_QUICK_ACTIONS = {
  CITIZEN: [
    { label: 'Report', href: '/citizen/report-issue', icon: Plus },
    { label: 'Tanker', href: '/citizen/tanker-booking', icon: Droplets },
    { label: 'Voice', href: '/voice-workspace', icon: Mic },
  ],
  GROUND_TEAM: [
    { label: 'Inspect', href: '/ground-team/inspection', icon: Plus },
    { label: 'Voice', href: '/voice-workspace', icon: Mic },
  ],
  LOCALITY_HEAD: [
    { label: 'Assign', href: '/locality-head/assignments', icon: Plus },
    { label: 'Tankers', href: '/locality-head/tankers', icon: Droplets },
    { label: 'Voice', href: '/voice-workspace', icon: Mic },
  ],
  ADMIN: [
    { label: 'Users', href: '/admin/users', icon: Plus },
    { label: 'Sensors', href: '/admin/sensors', icon: Droplets },
    { label: 'Voice', href: '/voice-workspace', icon: Mic },
  ],
};

export function Sidebar({
  role = 'CITIZEN',
  activeItemId = 'overview',
  onSelectItem,
  collapsed = false,
  onToggleCollapse,
  className = '',
}) {
  const navItems = getNavigationForRole(role);
  const quickActions = ROLE_QUICK_ACTIONS[role] || ROLE_QUICK_ACTIONS.CITIZEN;

  return (
    <aside
      aria-label="Primary dashboard sidebar"
      className={cn(
        'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:top-0 lg:z-40 lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden border-r border-[#143968]/80 bg-gradient-to-b from-[#081D38] via-[#0B2545] to-[#0D2E57] text-white shadow-[10px_0_32px_-16px_rgba(7,21,38,0.55)] transition-[width] duration-200',
        collapsed ? 'lg:w-20' : 'lg:w-64',
        className
      )}
    >
      {/* Fixed Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#081C36]/75 px-4 backdrop-blur-sm">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-[#040B1A] shadow-[0_6px_16px_-4px_rgba(14,165,233,0.4)]">
            <AquanexMark className="h-7 w-7" />
          </span>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-extrabold tracking-[0.12em] text-white">
                AQUANEX
              </span>
              <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CC7EE]">
                {role.replace(/_/g, ' ')}
              </span>
            </div>
          )}
        </Link>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#D5E3FF] transition-colors hover:border-[#5B9BD5]/40 hover:bg-[#134074] hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Role-Scoped Sticky Navigation */}
      <nav className="aquanex-sidebar-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const isActive = item.id === activeItemId;
          const showSection =
            !collapsed &&
            item.section &&
            item.section !== navItems[idx - 1]?.section;

          return (
            <div key={item.id}>
              {showSection && (
                <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7BB8EE]/80 first:pt-0">
                  {item.section}
                </p>
              )}
              <Link
                href={item.href}
                onClick={() => onSelectItem?.(item)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150',
                  isActive
                    ? 'border border-[#5B9BD5]/45 bg-gradient-to-r from-[#0E7490]/95 via-[#134074] to-[#134074]/90 font-semibold text-white shadow-[0_8px_20px_-8px_rgba(91,155,213,0.5)]'
                    : 'text-[#D5E3FF]/85 hover:bg-white/[0.08] hover:text-white',
                  collapsed && 'justify-center px-2 py-2'
                )}
              >
                {isActive && !collapsed && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-1 shrink-0 rounded-full bg-[#5EEAD4] shadow-[0_0_8px_rgba(94,234,212,0.8)]"
                  />
                )}
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105',
                    isActive ? 'text-white' : 'text-[#9DC3EB]/80 group-hover:text-white'
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            </div>
          );
        })}
      </nav>

      {/* Compact Quick Actions + Live Role Status */}
      {!collapsed && (
        <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
          <div className={cn('grid gap-1.5', quickActions.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
            {quickActions.map((qa) => {
              const QIcon = qa.icon;
              return (
                <Link
                  key={qa.href}
                  href={qa.href}
                  className="flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 px-1.5 py-1.5 text-[10.5px] font-medium text-[#DCEAF7]/90 transition hover:border-[#5B9BD5]/40 hover:bg-white/10 hover:text-white"
                >
                  <QIcon className="h-3 w-3 shrink-0 text-[#5B9BD5]" />
                  <span className="truncate">{qa.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#134074]/55 px-3 py-1.5">
            <Badge variant="accent" className="text-[10px]">
              {role.replace(/_/g, ' ')}
            </Badge>
            <span className="text-[10px] font-semibold text-[#DCEAF7]/75">Live Session</span>
          </div>
        </div>
      )}
    </aside>
  );
}
