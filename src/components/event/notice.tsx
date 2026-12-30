'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { Bell, BellOff } from 'lucide-react';
import { Actions, Button } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import type { I18n } from '@/i18n/create';
import { addDays, noticeAt } from '@/lib/domain/time';
import { allowNotices, isApp, setNotice } from '@/lib/platform';
import { savedEvents, saveNotice, wantsNotice, type SavedEvent } from '@/lib/store';

/** 幹事の日程の知らせを、いまの内容に合わせる。決まったあとや、全員が答えたあとは取り消す */
export function updateNotice({ messages: m, t }: I18n, event: SavedEvent, closed = false): void {
  const { id, admin, title, deadline, decided, count, expected = 0 } = event;
  if (!admin || !isApp()) return;
  const complete = expected > 0 && count >= expected;
  const when = wantsNotice() && !decided && !closed && !complete && noticeAt(deadline, new Date());
  void setNotice(
    id,
    when
      ? {
          title: t(when.tomorrow ? m.notice.tomorrow : m.notice.today, { title }),
          body: m.notice.body,
          at: when.at,
        }
      : null,
  );
}

/** 締め切りの前日に知らせるかを選ぶ。アプリの中でだけ出す */
export function NoticeSwitch({ deadline }: { deadline: string }) {
  const i18n = useI18n();
  const { messages: m, t, fullDay } = i18n;
  const [on, setOn] = useState(wantsNotice);
  const when = noticeAt(deadline, new Date());
  if (!isApp() || !when) return null;
  async function change() {
    if (!on && !(await allowNotices())) {
      toast.error(m.notice.denied);
      return;
    }
    saveNotice(!on);
    setOn(!on);
    for (const event of savedEvents()) updateNotice(i18n, event);
  }
  const Icon = on ? BellOff : Bell;
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-g3">
      {on && (
        <p className="text-note text-muted">
          {t(m.notice.on, {
            day: fullDay(when.tomorrow ? addDays(deadline, -1) : deadline),
            time: when.tomorrow ? '19:00' : '12:00',
          })}
        </p>
      )}
      <Actions>
        <Button variant="quiet" size="sm" className="px-0" onClick={() => void change()}>
          <Icon className="size-[1.125rem]" aria-hidden="true" />
          {on ? m.notice.stop : when.tomorrow ? m.notice.start : m.notice.startToday}
        </Button>
      </Actions>
    </div>
  );
}
