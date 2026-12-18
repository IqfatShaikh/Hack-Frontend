import { LocalityHeadAuthProvider } from '../../../features/locality-head/LocalityHeadAuthContext.jsx';

export const metadata = {
  title: 'AQUANEX | Locality Head Control Center',
  description:
    'Municipal water operations, incident assignments, fleet allocation, and IoT sensor monitoring for Locality Heads.',
};

export default function LocalityHeadSectionLayout({ children }) {
  return <LocalityHeadAuthProvider>{children}</LocalityHeadAuthProvider>;
}
