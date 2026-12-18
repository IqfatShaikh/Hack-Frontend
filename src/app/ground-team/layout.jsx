'use client';

import { GroundTeamAuthProvider } from '../../features/ground-team/GroundTeamAuthContext.jsx';

export default function GroundTeamLayout({ children }) {
  return <GroundTeamAuthProvider>{children}</GroundTeamAuthProvider>;
}
