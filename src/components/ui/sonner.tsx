'use client';
import { Toaster as Sonner } from 'sonner';
import { useI18n } from '@/i18n/context';

export function Toaster() {
  const { messages } = useI18n();
  return (
    <Sonner
      theme="light"
      position="top-center"
      containerAriaLabel={messages.common.notifications}
      duration={3000}
      // iPhone の時計や切り欠きに重ねない
      mobileOffset={{ top: 'max(1rem, env(safe-area-inset-top))' }}
      visibleToasts={1}
      toastOptions={{ classNames: { toast: '!rounded-control !border-0 !bg-main !text-sub' } }}
      // 既定の書体は iOS の WebView で日本語が □ になるので、本文と同じ指定にする
      style={{ fontFamily: 'var(--app-font)' }}
    />
  );
}
