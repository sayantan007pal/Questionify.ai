import { AuthPage } from '@/components/AuthPage';

export const metadata = { title: 'Create account · Questionify' };

export default function RegisterPage() {
  return <AuthPage mode="register" />;
}
