'use client';

import { useState } from 'react';
import { cn } from '../../lib/cn.js';
import { Breadcrumb } from './Breadcrumb.jsx';
import { Header } from './Header.jsx';
import { MobileNavigation } from './MobileNavigation.jsx';
import { Sidebar } from './Sidebar.jsx';

/**
 * Single unified responsive AQUANEX workspace layout shared across all four user roles.
 */
export function DashboardLayout({
  role = 'CITIZEN',
  userName = 'Sample User',
  title = 'AQUANEX Design System',
  breadcrumbs = [],
  activeItemId = 'overview',
  onSelectNavItem,
  unreadCount = 0,
  searchValue = '',
  onSearchChange,
  headerRightSlot,
  children,
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-br from-[#F4F8FC] via-[#EDF4FC] to-[#E6EFFA] text-[#0B1C30]">
      <Sidebar
        role={role}
        activeItemId={activeItemId}
        onSelectItem={onSelectNavItem}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        role={role}
        activeItemId={activeItemId}
        onSelectItem={onSelectNavItem}
      />

      <div
        className={cn(
          'flex min-h-screen min-w-0 flex-col transition-[margin] duration-200',
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
        )}
      >
        <Header
          title={title}
          role={role}
          userName={userName}
          unreadCount={unreadCount}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          rightSlot={headerRightSlot}
        />

        {headerRightSlot && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-b border-[#DCEAF7] bg-white px-4 py-2 sm:hidden">
            {headerRightSlot}
          </div>
        )}

        <main className="relative z-0 flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
