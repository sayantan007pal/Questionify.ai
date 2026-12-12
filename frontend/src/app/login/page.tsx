import { AuthPage } from '@/components/AuthPage';

export const metadata = { title: 'Sign in · Questionify' };

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
