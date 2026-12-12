import { redirect } from 'next/navigation';

// Rendered per request so the redirect is a real 307 with a Location header (a static one has none).
export const dynamic = 'force-dynamic';

// No landing page in the redesign: home is the dashboard, and the (app) layout sends signed-out visitors to /login.
export default function RootPage() {
  redirect('/dashboard');
}
