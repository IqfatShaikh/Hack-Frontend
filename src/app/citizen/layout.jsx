'use client';

import { CitizenAuthProvider } from '../../features/citizen/CitizenAuthContext.jsx';

export default function CitizenLayout({ children }) {
  return <CitizenAuthProvider>{children}</CitizenAuthProvider>;
}
