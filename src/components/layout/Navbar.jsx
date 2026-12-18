import Link from 'next/link';
import { AquanexLogo } from '../brand/AquanexLogo.jsx';
import { Badge } from '../ui/Badge.jsx';
import { Container } from './Container.jsx';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#B7C8E1] bg-white">
      <Container className="flex min-h-16 flex-wrap items-center justify-between gap-3 py-2.5">
        <Link href="/">
          <AquanexLogo variant="dark" subtitle="Water Intelligence Platform" />
        </Link>

        <nav
          aria-label="Primary portal navigation"
          className="flex flex-wrap items-center gap-2 sm:gap-2.5"
        >
          <Badge variant="mint" className="hidden lg:inline-flex">
            Civic Water Platform
          </Badge>
          <Link
            href="/citizen"
            className="rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#134074]"
          >
            Citizen Portal
          </Link>
          <Link
            href="/ground-team"
            className="rounded-lg border border-[#B7C8E1] bg-[#EAF1FF] px-3 py-1.5 text-xs font-semibold text-[#0B2545] transition hover:bg-[#D5E3FF]"
          >
            Ground Team
          </Link>
          <Link
            href="/locality-head"
            className="rounded-lg border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#134074] transition hover:bg-[#EAF1FF]"
          >
            Locality Head
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] transition hover:bg-[#EAF1FF]"
          >
            Admin
          </Link>
          <Link
            href="/design-system"
            className="rounded-lg border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#38485D] transition hover:bg-[#EAF1FF] hover:text-[#0B2545]"
          >
            Design System
          </Link>
          <Link
            href="/voice-workspace"
            className="rounded-lg border border-[#134074] bg-white px-3 py-1.5 text-xs font-semibold text-[#134074] transition hover:bg-[#EBF1FF]"
          >
            Voice Workspace
          </Link>
        </nav>
      </Container>
    </header>
  );
}
