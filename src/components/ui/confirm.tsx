'use client';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AlertDialog } from 'radix-ui';
import { useI18n } from '@/i18n/context';
import { Button } from './button';

type Request = { title: string; text: string; action: string; children?: ReactNode };
const Context = createContext<((request: Request) => Promise<boolean>) | null>(null);

/** 決定・削除の前に確かめる。最初のフォーカスは「やめる」に置く */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { messages } = useI18n();
  const [request, setRequest] = useState<Request | null>(null);
  const [open, setOpen] = useState(false);
  const pending = useRef<((accepted: boolean) => void) | null>(null);
  const confirm = useCallback(
    (next: Request) =>
      new Promise<boolean>((resolve) => {
        pending.current?.(false);
        pending.current = resolve;
        setRequest(next);
        setOpen(true);
      }),
    [],
  );
  function finish(accepted: boolean) {
    pending.current?.(accepted);
    pending.current = null;
    setOpen(false);
  }
  return (
    <Context.Provider value={confirm}>
      {children}
      <AlertDialog.Root open={open} onOpenChange={(next) => !next && finish(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-main/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(26rem,calc(100%-2.625rem))] -translate-1/2 flex-col gap-g2 overflow-y-auto rounded-panel bg-paper p-g4">
            <AlertDialog.Title className="text-head font-extrabold wrap-anywhere">
              {request?.title}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-note text-muted">
              {request?.text}
            </AlertDialog.Description>
            {request?.children}
            <div className="mt-g3 flex justify-end gap-g2">
              <AlertDialog.Cancel asChild>
                <Button variant="outline">{messages.common.cancel}</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild onClick={() => finish(true)}>
                <Button>{request?.action}</Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Context.Provider>
  );
}
export function useConfirm() {
  const confirm = useContext(Context);
  if (!confirm) throw new Error('ConfirmProvider is required');
  return confirm;
}
