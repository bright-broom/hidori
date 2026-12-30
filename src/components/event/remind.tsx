import { Link2 } from 'lucide-react';
import { SendLabel, useCopy, useSend } from '@/components/shell';
import { Actions, Button, Panel, SectionTitle } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { today } from '@/lib/domain/time';
import { reminderText } from './invitation';
import { NoticeSwitch } from './notice';
import type { EventProps } from './types';

/** 幹事が見る、回答の集まり具合と、まだの人への催促 */
export function RemindCard({
  data,
  show,
  closed,
  link,
}: Pick<EventProps, 'data' | 'show'> & { closed: boolean; link: () => string }) {
  const i18n = useI18n();
  const { messages: m, t } = i18n;
  const copy = useCopy();
  const send = useSend();
  const { plan, answers } = data;
  const count = answers.length;
  const total = plan.expected ?? 0;
  const left = total - count;
  const complete = total > 0 && left <= 0;
  const text = reminderText(i18n, plan, count, today());
  return (
    <Panel className="flex flex-col gap-g3">
      <SectionTitle
        title={complete ? m.remind.complete : m.remind.title}
        note={left > 0 ? t(m.remind.left, { count: left }) : ''}
      />
      {total > 0 && (
        <div className="flex flex-col gap-g2">
          <p className="font-bold">{t(m.remind.progress, { total, count })}</p>
          <span aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            <span className="bg-main" style={{ flex: count }} />
            {left > 0 && <span className="bg-track" style={{ flex: left }} />}
          </span>
        </div>
      )}
      {closed ? (
        // 締め切ったあとに催促しても答えられないので、先に期限を延ばしてもらう
        !complete && (
          <>
            <p className="text-note text-muted">{m.remind.closed}</p>
            <Actions>
              <Button variant="outline" onClick={() => show('details')}>
                {m.remind.extend}
              </Button>
            </Actions>
          </>
        )
      ) : (
        <>
          {!complete && (
            <p className="rounded-control bg-soft p-g3 text-note whitespace-pre-line wrap-anywhere">
              {text}
              <span className="block text-muted">{m.send.plusLink}</span>
            </p>
          )}
          <Actions>
            <Button variant="outline" onClick={() => void copy(link())}>
              <Link2 className="size-[1.125rem]" aria-hidden="true" />
              {m.send.link}
            </Button>
            {!complete && (
              <Button onClick={() => void send(`${text}\n${link()}`)}>
                <SendLabel copy={m.remind.copy} />
              </Button>
            )}
          </Actions>
          {!complete && <NoticeSwitch deadline={plan.deadline} />}
          {!total && (
            <Actions>
              <Button variant="quiet" size="sm" className="px-0" onClick={() => show('details')}>
                {m.remind.setTotal}
              </Button>
            </Actions>
          )}
        </>
      )}
    </Panel>
  );
}
