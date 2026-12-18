'use client';

import { UnifiedLoginForm } from '../auth/UnifiedLoginForm.jsx';
import { useCitizenAuth } from './CitizenAuthContext.jsx';

export function CitizenAuthGate() {
  const { authError } = useCitizenAuth();
  return <UnifiedLoginForm initialError={authError} />;
}
