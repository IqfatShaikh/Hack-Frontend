'use client';

const CONNECTION_META = {
  demo: {
    label: 'Browser Demo Mode',
    dotClass: 'bg-[#5B9BD5]',
  },
  connected: {
    label: 'Gemini Live Voice',
    dotClass: 'bg-[#0D9488] animate-pulse',
  },
  connecting: {
    label: 'Connecting Gemini Live...',
    dotClass: 'bg-[#F59E0B] animate-pulse',
  },
  fallback: {
    label: 'Live Tool & Text Mode',
    dotClass: 'bg-[#5B9BD5]',
  },
  error: {
    label: 'Attention Needed',
    dotClass: 'bg-[#DC2626]',
  },
  disconnected: {
    label: 'Ready to Connect',
    dotClass: 'bg-[#68788F]',
  },
};

export function ConnectionStatus({ status = 'demo', className = '' }) {
  const meta = CONNECTION_META[status] || CONNECTION_META.disconnected;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${className}`}>
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}
