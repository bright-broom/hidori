'use client';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useI18n } from '@/i18n/context';
import { Button } from './button';

/** スマホでは下から出る小さな画面。PC では中央に出す */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const { messages } = useI18n();
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-main/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-3rem)] flex-col gap-g3 overflow-y-auto overscroll-contain rounded-t-panel bg-paper p-g4 pb-[max(2.125rem,env(safe-area-inset-bottom))] data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-16 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[28rem] sm:-translate-1/2 sm:rounded-panel sm:pb-g4"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-head font-extrabold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button
                variant="quiet"
                size="icon"
                className="-me-2.5"
                aria-label={messages.common.close}
              >
                <X className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
