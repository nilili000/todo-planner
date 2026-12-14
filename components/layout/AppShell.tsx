'use client';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import ErrorToast from './ErrorToast';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const noChrome = pathname === '/login';

  if (noChrome) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-auto">{children}</main>
      <ErrorToast />
    </div>
  );
}
