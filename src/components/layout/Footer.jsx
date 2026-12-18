import { AquanexLogo } from '../brand/AquanexLogo.jsx';
import { Container } from './Container.jsx';

export function Footer() {
  return (
    <footer className="border-t border-[#B7C8E1] bg-white py-6 text-xs text-[#38485D]">
      <Container className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="flex items-center gap-3">
          <AquanexLogo variant="dark" compact />
          <p>
            <strong className="text-[#0B2545]">AQUANEX</strong> — AI-Powered Water Intelligence &amp; Management
          </p>
        </div>
        <p>Team QUBIX • Every Signal Matters • Every Drop Counts</p>
      </Container>
    </footer>
  );
}
