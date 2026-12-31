'use client';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Dock, Screen } from '@/components/shell';
import {
  Actions,
  Avatar,
  Button,
  Disclosure,
  MarkIcon,
  PageTitle,
  Panel,
  SectionTitle,
  StarButton,
} from '@/components/ui';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import type { Answer, Mark } from '@/lib/domain/types';
import type { EventProps } from './types';

type Props = EventProps & {
  onStar: (id: string) => void;
  onRemove: (id: string) => Promise<unknown>;
};
/** 回答した人の一覧。外せない人の指定・コメント・代わりの修正は、幹事だけが使う */
function PeopleCard({ data, show, onStar, onRemove }: Props) {
  const { messages: m, t } = useI18n();
  const confirm = useConfirm();
  const [open, setOpen] = useState('');
  return (
    <Panel>
      <SectionTitle
        title={t(m.common.people, { count: data.answers.length })}
        note={m.people.note}
      />
      <ul className="mt-g2">
        {data.answers.map((answer, index) => (
          <li key={answer.id} className="py-g1">
            <div className="flex items-center gap-g3">
              <Disclosure
                open={open === answer.id}
                label={t(m.people.more, { name: answer.name })}
                onToggle={() => setOpen(open === answer.id ? '' : answer.id)}
              >
                <Avatar name={answer.name} index={index} className="size-[2.125rem] text-base" />
                <span className="min-w-0 flex-1 py-1 leading-snug">
                  <span className="block font-bold wrap-anywhere">{answer.name}</span>
                  {answer.comment && (
                    <span className="block text-note text-muted wrap-anywhere">
                      {answer.comment}
                    </span>
                  )}
                </span>
              </Disclosure>
              <StarButton
                pressed={data.must.has(answer.id)}
                label={t(m.people.star, { name: answer.name })}
                onClick={() => onStar(answer.id)}
              />
            </div>
            {open === answer.id && (
              <div className="py-g2">
                <Actions>
                  <Button variant="soft" size="sm" onClick={() => show('answer', answer.id)}>
                    {m.people.edit}
                  </Button>
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={async () => {
                      const accepted = await confirm({
                        title: t(m.people.removeTitle, { name: answer.name }),
                        text: m.people.removeText,
                        action: m.common.remove,
                      });
                      if (accepted) await onRemove(answer.id);
                    }}
                  >
                    {m.common.remove}
                  </Button>
                </Actions>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
export function PeopleView(props: Props) {
  const { messages: m } = useI18n();
  return (
    <Screen
      stage={
        <PageTitle event={props.data.plan.title} title={m.people.title}>
          {m.people.lead}
        </PageTitle>
      }
      dock={
        <Dock>
          <Button variant="dock" size="lg" onClick={() => props.show('result')}>
            <ArrowLeft className="size-[1.125rem]" aria-hidden="true" />
            {m.people.back}
          </Button>
        </Dock>
      }
    >
      <PeopleCard {...props} />
    </Screen>
  );
}

/** 回答に添えられたコメント。参加者には、見えると伝えてから書いてもらったものだけを出す */
export function Comments({ data }: Pick<EventProps, 'data'>) {
  const { messages: m } = useI18n();
  const shown = data.answers.flatMap((answer, index) =>
    answer.comment && (data.admin || answer.open) ? [{ ...answer, index }] : [],
  );
  if (!shown.length) return null;
  return (
    <Panel className="flex flex-col gap-g3">
      <SectionTitle title={m.decided.comments} />
      <ul className="flex flex-col gap-g3">
        {shown.map(({ id, name, comment, index }) => (
          <li key={id} className="flex gap-g3">
            <Avatar name={name} index={index} className="size-[2.125rem] text-base" />
            <div className="min-w-0 leading-snug">
              <p className="font-bold wrap-anywhere">{name}</p>
              <p className="text-note wrap-anywhere">{comment}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** 決定のあとの「参加する人」。都合ごとに名前を並べる */
export function Attendance({
  groups,
}: {
  groups: readonly { mark: Mark; people: readonly Answer[] }[];
}) {
  const { messages: m } = useI18n();
  const labels: Record<Mark, string> = { 2: m.answer.yes, 1: m.answer.maybe, 0: m.answer.no };
  return (
    <div className="flex flex-col gap-g3">
      {groups
        .filter(({ people }) => people.length)
        .map(({ mark, people }) => (
          <div key={mark}>
            <p className="flex items-center gap-g1 text-note font-bold">
              <MarkIcon mark={mark} />
              {labels[mark]}
            </p>
            <ul className="mt-g1 flex flex-wrap gap-x-3 gap-y-g2">
              {people.map((person) => (
                <li key={person.id} className="wrap-anywhere">
                  {person.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}
