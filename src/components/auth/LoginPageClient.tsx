'use client';

import { useRouter } from 'next/navigation';
import LoginScreen from '@/components/auth/LoginScreen';
import { setClientAuthSession } from '@/lib/auth/sessionClient';

interface LoginPageClientProps {
  nextPath: string;
}

export default function LoginPageClient({ nextPath }: LoginPageClientProps) {
  const router = useRouter();

  return (
    <LoginScreen
      onLogin={(user) => {
        setClientAuthSession(user.uid, user.email);
        router.push(nextPath);
      }}
    />
  );
}
