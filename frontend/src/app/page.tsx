import { LandingScreen } from '@/design-system/templates/LandingScreen';
import { SignedInRedirect } from './SignedInRedirect';

// The public home page. Signed-in visitors go straight on to their dashboard.
export default function HomePage() {
  return (
    <>
      <SignedInRedirect />
      <LandingScreen />
    </>
  );
}
