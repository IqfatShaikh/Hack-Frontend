'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  className = '',
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the dialog container only when initially opened, never stealing focus from child inputs on re-render.
    if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
      dialogRef.current.focus();
    }

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Dialog'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 focus:outline-none"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onClose?.()}
            className="fixed inset-0 bg-[#0B1C30]/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'relative z-10 w-full overflow-hidden rounded-2xl border border-[#B7C8E1] bg-white shadow-2xl',
              SIZE_CLASSES[size] || SIZE_CLASSES.md,
              className
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#B7C8E1] bg-[#F4F8FC] px-6 py-4">
              <div>
                {title && (
                  <h2 className="font-display text-lg font-semibold text-[#0B2545]">{title}</h2>
                )}
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#38485D]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => onClose?.()}
                className="rounded-lg p-1.5 text-[#38485D] transition hover:bg-[#EAF1FF] hover:text-[#0B2545]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto px-6 py-5 text-sm text-[#0B1C30]">
              {children}
            </div>

            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#B7C8E1] bg-[#F4F8FC] px-6 py-3.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
