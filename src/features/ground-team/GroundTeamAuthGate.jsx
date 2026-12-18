'use client';

import { UnifiedLoginForm } from '../auth/UnifiedLoginForm.jsx';
import { useGroundTeamAuth } from './GroundTeamAuthContext.jsx';

export function GroundTeamAuthGate() {
  const { authError } = useGroundTeamAuth();
  return <UnifiedLoginForm initialError={authError} />;
}
