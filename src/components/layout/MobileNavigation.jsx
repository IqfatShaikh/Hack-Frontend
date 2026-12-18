'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { getNavigationForRole } from '../../lib/navigationConfig.js';
import { AquanexMark } from '../brand/AquanexLogo.jsx';
import { Badge } from '../ui/Badge.jsx';

export function MobileNavigation({
  isOpen = false,
  onClose,
  role = 'CITIZEN',
  activeItemId = 'overview',
  onSelectItem,
  showBottomBar = true,
}) {
  const navItems = getNavigationForRole(role);
  const bottomItems = navItems.slice(0, 4);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  return (
    <>
      {/* Responsive Slide-Over Drawer for Mobile & Tablet (< lg) */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => onClose?.()}
              className="fixed inset-0 bg-[#0B1C30]/50 backdrop-blur-xs"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-[#0B2545] text-white shadow-2xl"
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#134074] px-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-[#040B1A] shadow-sm">
                    <AquanexMark className="h-7 w-7" />
                  </span>
                  <div>
                    <span className="block font-display text-base font-extrabold tracking-[0.12em] text-white">
                      AQUANEX
                    </span>
                    <Badge variant="accent" className="mt-0.5 text-[10px]">
                      {role.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close mobile menu"
                  onClick={() => onClose?.()}
                  className="rounded-lg p-1.5 text-[#D5E3FF] hover:bg-[#134074] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {navItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeItemId;
                  const showSection =
                    item.section && item.section !== navItems[idx - 1]?.section;
                  return (
                    <div key={item.id}>
                      {showSection && (
                        <p className="px-3.5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-[#5B9BD5] first:pt-0">
                          {item.section}
                        </p>
                      )}
                      <Link
                        href={item.href}
                        onClick={() => {
                          onSelectItem?.(item);
                          onClose?.();
                        }}
                        className={cn(
                          'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-[#134074] font-semibold text-white'
                            : 'text-[#D5E3FF] hover:bg-[#134074]/60 hover:text-white'
                        )}
                      >
                        <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-[#5B9BD5]' : 'text-[#D5E3FF]/80')} />
                        <span>{item.label}</span>
                      </Link>
                    </div>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Compact Bottom Quick-Nav for Mobile & Tablet (< lg) */}
      {showBottomBar && (
        <nav
          aria-label="Quick mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-[#B7C8E1] bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
        >
          {bottomItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeItemId;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => onSelectItem?.(item)}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-medium',
                  isActive ? 'font-bold text-[#0B2545]' : 'text-[#38485D]'
                )}
              >
                <Icon className={cn('h-4 w-4', isActive ? 'text-[#134074]' : 'text-[#68788F]')} />
                <span className="max-w-[72px] truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
