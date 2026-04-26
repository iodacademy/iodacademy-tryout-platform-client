'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import LoginScreen from '@/components/auth/LoginScreen';
import { setClientAuthSession } from '@/lib/auth/sessionClient';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawNextPath = searchParams.get('next');
  const nextPath = rawNextPath && rawNextPath.startsWith('/') ? rawNextPath : '/dashboard';

  return (
    <LoginScreen
      onLogin={(user) => {
        setClientAuthSession(user.uid, user.email);
        router.push(nextPath);
      }}
    />
  );
}