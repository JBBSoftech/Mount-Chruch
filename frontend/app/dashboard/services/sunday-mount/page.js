'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SundayMountRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/sunday?tab=sunday-mount');
  }, [router]);
  return null;
}
