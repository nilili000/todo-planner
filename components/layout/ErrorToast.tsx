'use client';
import { useEffect, useState } from 'react';
import { ApiError } from '@/lib/api';

export default function ErrorToast() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    const onRejection = (e: PromiseRejectionEvent) => {
      if (!(e.reason instanceof ApiError)) return;
      e.preventDefault();
      setMessage(e.reason.message);
    };
    window.addEventListener('unhandledrejection', onRejection);
    return () => window.removeEventListener('unhandledrejection', onRejection);
  }, []);

  if (!message) return null;
  return (
    <div role="alert" className="fixed bottom-4 right-4 z-[60] flex items-center gap-3 bg-red-600 text-white text-sm rounded-lg shadow-lg px-4 py-3">
      {message}
      <button onClick={() => setMessage('')} aria-label="닫기">×</button>
    </div>
  );
}
