import { AdminAuthProvider } from '../../../features/admin/AdminAuthContext.jsx';

export const metadata = {
  title: 'AQUANEX | Admin Command Centre',
  description:
    'Platform-wide water intelligence, locality oversight, user administration, AI risk review, and simulated IoT monitoring.',
};

export default function AdminSectionLayout({ children }) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>;
}
