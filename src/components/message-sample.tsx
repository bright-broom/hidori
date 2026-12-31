'use client';
import { Copy } from 'lucide-react';
import { useCopy } from '@/components/shell';
import { Actions, Button } from '@/components/ui';
import { useI18n } from '@/i18n/context';

/** そのまま送れる文。押すとコピーする */
export function MessageSample({ title, text }: { title: string; text: string }) {
  const { messages: m, t } = useI18n();
  const copy = useCopy();
  return (
    <section className="flex h-full flex-col gap-g3 rounded-panel bg-canvas p-g4">
      <h3 className="font-bold">{title}</h3>
      <p className="flex-1 rounded-control bg-paper p-g3 text-note whitespace-pre-line wrap-anywhere">
        {text}
      </p>
      <Actions>
        <Button
          variant="outline"
          size="sm"
          aria-label={t(m.common.copyNamed, { name: title })}
          onClick={() => void copy(text)}
        >
          <Copy className="size-4" aria-hidden="true" />
          {m.common.copy}
        </Button>
      </Actions>
    </section>
  );
}
