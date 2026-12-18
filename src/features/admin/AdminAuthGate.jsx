'use client';

import { UnifiedLoginForm } from '../auth/UnifiedLoginForm.jsx';
import { useAdminAuth } from './AdminAuthContext.jsx';

export function AdminAuthGate() {
  const { authError } = useAdminAuth();
  return <UnifiedLoginForm initialError={authError} />;
}
