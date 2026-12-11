'use client';

import { useRouter } from 'next/navigation';
import LoginScreen from '@/components/auth/LoginScreen';
import { createServerAuthSession } from '@/lib/auth/sessionClient';

interface LoginPageClientProps {
  nextPath: string;
}

export default function LoginPageClient({ nextPath }: LoginPageClientProps) {
  const router = useRouter();

  return (
    <LoginScreen
      nextPath={nextPath}
      onLogin={async (user) => {
        await createServerAuthSession();
        // Gunakan nextPath dari user jika ada (kasus iOS redirect yang menyimpan path sebelumnya)
        // Fallback ke nextPath dari prop halaman
        const destination = user.nextPath || nextPath;
        router.push(destination);
      }}
    />
  );
}
