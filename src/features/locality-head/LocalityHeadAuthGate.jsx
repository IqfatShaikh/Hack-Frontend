'use client';

import { UnifiedLoginForm } from '../auth/UnifiedLoginForm.jsx';
import { useLocalityHeadAuth } from './LocalityHeadAuthContext.jsx';

export function LocalityHeadAuthGate() {
  const { authError } = useLocalityHeadAuth();
  return <UnifiedLoginForm initialError={authError} />;
}
