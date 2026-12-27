'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { BigDate, DateTile } from '@/components/slots';
import { Avatar, Crowd, MarkIcon, MarkSwitch } from '@/components/ui';
import type { AboutText } from '@/i18n/about';
import { useI18n } from '@/i18n/context';
import { newSecret, seal } from '@/lib/crypto';
import { tally } from '@/lib/domain/plan';
import type { Answer, Mark, Marks, Plan } from '@/lib/domain/types';

/** 紹介ページの見本。画像ではなく、本物の部品・集計・暗号で動かす */
const slots = ['2027-05-14', '2027-05-15', '2027-05-21'].map((date) => ({
  id: date,
  date,
  time: '19:00',
  text: '',
}));
const sample: readonly Marks[] = [
  { [slots[0].id]: 2, [slots[1].id]: 2, [slots[2].id]: 1 },
  { [slots[0].id]: 2, [slots[1].id]: 1, [slots[2].id]: 2 },
];
type Sample = {
  text: AboutText;
  marks: Marks;
  answers: readonly Answer[];
  choose: (id: string, mark: Mark) => void;
};
const Context = createContext<Sample | null>(null);
const useSample = () => useContext(Context)!;

export function SampleProvider({ text, children }: { text: AboutText; children: ReactNode }) {
  const [marks, setMarks] = useState<Marks>({});
  const answers: Answer[] = [
    ...text.demo.people.map((name, index) => ({
      id: name,
      name,
      comment: '',
      marks: sample[index],
    })),
    ...(Object.keys(marks).length ? [{ id: 'you', name: text.demo.you, comment: '', marks }] : []),
  ];
  const choose = (id: string, mark: Mark) => setMarks({ ...marks, [id]: mark });
  return <Context value={{ text, marks, answers, choose }}>{children}</Context>;
}

export function AnswerSample() {
  const { text, marks, answers, choose } = useSample();
  const { messages: m, t, slot: slotName } = useI18n();
  const labels: Record<Mark, string> = { 2: m.answer.yes, 1: m.answer.maybe, 0: m.answer.no };
  const plan = { slots } as unknown as Plan;
  const [best] = tally(plan, answers, new Set());
  return (
    <div
      role="group"
      aria-label={text.demo.label}
      className="-mx-g2 flex min-w-0 flex-col gap-g3 rounded-panel bg-paper p-g4 sm:mx-0"
    >
      <div>
        <p className="text-head font-extrabold">{text.demo.title}</p>
        <p className="text-note text-muted">{text.demo.note}</p>
      </div>
      <ul>
        {slots.map((slot) => (
          <li key={slot.id} className="flex items-center justify-between gap-g2 py-g1">
            <DateTile slot={slot} tone={slot.id === best.slot.id ? 'accent' : 'plain'} />
            <MarkSwitch
              label={slotName(slot)}
              labels={labels}
              value={marks[slot.id]}
              onChange={(mark) => choose(slot.id, mark)}
            />
          </li>
        ))}
      </ul>
      <div
        aria-live="polite"
        className="flex flex-wrap items-end justify-between gap-g3 rounded-control bg-soft p-g3"
      >
        <div className="min-w-0">
          <p className="text-note">{m.result.best}</p>
          <BigDate slot={best.slot} size="hero" />
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-g2 text-note sm:flex-col sm:items-end sm:gap-g1">
          <Crowd
            people={best.yes.map((person) => ({
              name: person.name,
              index: answers.indexOf(person),
            }))}
          />
          {t(m.result.ratio, { total: answers.length, count: best.yes.length })}
        </div>
      </div>
    </div>
  );
}

/** 同じ回答が、リンクを持つ人と運営者にどう見えるかを並べる */
export function SealedSample() {
  const { text, marks } = useSample();
  const { day } = useI18n();
  const [sealed, setSealed] = useState('');
  useEffect(() => {
    let current = true;
    void seal(newSecret(), 'sample', { name: text.demo.you, comment: '', marks })
      .then((value) => current && setSealed(value))
      // 暗号を使えない古いブラウザでは、文字列を出さないだけにする
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [marks, text]);
  return (
    <div className="flex min-w-0 flex-col gap-g4">
      <div>
        <p className="mb-g2 text-note">{text.sealed.seen}</p>
        <div className="flex flex-wrap items-center gap-x-g4 gap-y-g2 rounded-control bg-paper p-g3 text-main">
          <span className="flex items-center gap-g2 font-bold">
            <Avatar name={text.demo.you} index={2} />
            {text.demo.you}
          </span>
          {slots.map((slot) => (
            <span key={slot.id} className="flex items-center gap-g1 whitespace-nowrap">
              {day(slot.date)}
              {marks[slot.id] === undefined ? (
                <span aria-hidden="true" className="h-0.5 w-3.5 rounded-full bg-line" />
              ) : (
                <MarkIcon mark={marks[slot.id]} />
              )}
            </span>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-g2 text-note">{text.sealed.stored}</p>
        <p
          data-testid="sealed"
          translate="no"
          className="min-h-36 rounded-control border border-muted p-g3 text-note leading-relaxed break-all text-accent sm:min-h-24"
        >
          {sealed}
        </p>
        <p className="mt-g2 text-note">{text.sealed.note}</p>
      </div>
    </div>
  );
}
