'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { registerSiteTools } from '@/lib/webmcp';

export default function WebMcpTools() {
  const isAdmin = usePathname().startsWith('/admin');

  useEffect(() => {
    if (isAdmin) return;
    const controller = new AbortController();
    registerSiteTools(document, window, controller.signal);
    return () => controller.abort();
  }, [isAdmin]);

  return null;
}
