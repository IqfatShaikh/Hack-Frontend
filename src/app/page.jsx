import { ScrollAnimationProvider } from '../components/animations/ScrollAnimationProvider.jsx';
import { HeroPhaseBSection } from '../components/hero/HeroPhaseBSection.jsx';
import { PhaseCSmartInfrastructure } from '../components/infrastructure/PhaseCSmartInfrastructure.jsx';

export default function WelcomePage() {
  return (
    <ScrollAnimationProvider>
      <HeroPhaseBSection>
        <PhaseCSmartInfrastructure />
      </HeroPhaseBSection>
    </ScrollAnimationProvider>
  );
}
