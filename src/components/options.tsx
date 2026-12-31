'use client';
import { useState } from 'react';
import { Actions, Button, Choices, Field, Panel, TextArea, TextInput } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { addDays, joinTime, today } from '@/lib/domain/time';
import { LIMITS } from '@/lib/domain/types';

type Values = {
  deadline: string;
  expected?: number;
  minutes: number;
  memo: string;
  hidden?: boolean;
};
/** 期限・人数・所要時間・メモ。作るときと直すときで同じものを使う */
export function OptionFields({
  value,
  first,
  locked = false,
  onChange,
}: {
  value: Values;
  /** いちばん早い候補の日 */
  first: string;
  /** 「幹事だけ」を外せない。見えないと伝えて集めた回答を、あとから見せないため */
  locked?: boolean;
  onChange: (patch: Partial<Values>) => void;
}) {
  const { messages: m, t, day } = useI18n();
  const now = today();
  const lengths = [...new Set([60, 120, 180, value.minutes])].toSorted((a, b) => a - b);
  return (
    <Panel className="flex flex-col gap-g4">
      <div className="flex flex-col gap-g2">
        <Field id="deadline" label={m.options.deadline}>
          <TextInput
            id="deadline"
            type="date"
            min={now}
            value={value.deadline}
            onChange={({ target }) => onChange({ deadline: target.value })}
          />
        </Field>
        <Choices
          label={m.options.deadline}
          options={[
            { value: addDays(now, 3), label: t(m.options.inDays, { count: 3 }) },
            { value: addDays(now, 7), label: m.options.inWeek },
            { value: '', label: m.common.none },
          ]}
          selected={[value.deadline]}
          onSelect={(deadline) => onChange({ deadline })}
        />
        {first && value.deadline > first && (
          <p className="text-note font-bold" role="status">
            {t(m.options.late, { day: day(first) })}
          </p>
        )}
      </div>
      <Field id="expected" label={m.options.expected} hint={m.options.expectedHint}>
        <TextInput
          id="expected"
          inputMode="numeric"
          maxLength={3}
          placeholder={m.options.expectedPlaceholder}
          value={value.expected || ''}
          onChange={({ target }) => {
            // 全角で入れた数字も受け取る
            const digits = target.value.normalize('NFKC').replace(/\D/g, '');
            onChange({ expected: Math.min(Number(digits), LIMITS.people) });
          }}
        />
      </Field>
      <div className="flex flex-col gap-g2">
        <span className="text-note text-muted">{m.options.visibility}</span>
        {!locked && (
          <Choices
            label={m.options.visibility}
            options={[
              { value: 'all', label: m.options.everyone },
              { value: 'organizer', label: m.options.organizer },
            ]}
            selected={[value.hidden ? 'organizer' : 'all']}
            onSelect={(choice) => onChange({ hidden: choice === 'organizer' })}
          />
        )}
        {value.hidden && (
          <p className="text-note">
            {locked ? m.options.organizerLocked : m.options.organizerNote}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-g2">
        <span className="text-note text-muted">{m.options.length}</span>
        <Choices
          label={m.options.length}
          options={lengths.map((minutes) => ({
            value: minutes,
            label:
              minutes % 60
                ? t(m.options.minutes, { count: minutes })
                : t(m.options.hours, { count: minutes / 60 }),
          }))}
          selected={[value.minutes]}
          onSelect={(minutes) => onChange({ minutes })}
        />
      </div>
      <Field id="memo" label={m.options.memo}>
        <TextArea
          id="memo"
          maxLength={LIMITS.memo}
          placeholder={m.options.memoPlaceholder}
          value={value.memo}
          onChange={({ target }) => onChange({ memo: target.value })}
        />
      </Field>
    </Panel>
  );
}
/** 時刻を足す。終わりも入れると「19:00〜21:00」の候補になる */
export function AddTime({ id, onAdd }: { id: string; onAdd: (time: string) => void }) {
  const { messages: m } = useI18n();
  const [time, setTime] = useState('');
  const [end, setEnd] = useState('');
  return (
    <form
      className="flex flex-col gap-g2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!time) return;
        onAdd(joinTime({ time, end: end === time ? '' : end }));
        setTime('');
        setEnd('');
      }}
    >
      <TimeRange id={id} time={time} end={end} onTime={setTime} onEnd={setEnd} />
      <Actions>
        <Button type="submit" variant="soft">
          {m.options.addTime}
        </Button>
      </Actions>
    </form>
  );
}
export function TimeRange({
  id,
  time,
  end,
  hint,
  onTime,
  onEnd,
}: {
  id: string;
  time: string;
  end: string;
  hint?: string;
  onTime: (value: string) => void;
  onEnd: (value: string) => void;
}) {
  const { messages: m } = useI18n();
  return (
    <div className="flex flex-col gap-g1">
      <div className="grid grid-cols-2 gap-g2">
        <Field id={id} label={m.options.start}>
          <TextInput
            id={id}
            type="time"
            value={time}
            onChange={({ target }) => onTime(target.value)}
          />
        </Field>
        <Field id={`${id}-end`} label={m.options.end}>
          <TextInput
            id={`${id}-end`}
            type="time"
            value={end}
            onChange={({ target }) => onEnd(target.value)}
          />
        </Field>
      </div>
      <p className="text-note text-muted">{hint ?? m.options.endHint}</p>
    </div>
  );
}
export function AddField({
  id,
  label,
  placeholder,
  onAdd,
}: {
  id: string;
  label: string;
  placeholder?: string;
  onAdd: (value: string) => void;
}) {
  const { messages: m } = useI18n();
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!value.trim()) return;
        onAdd(value.trim());
        setValue('');
      }}
    >
      <Field id={id} label={label}>
        <div className="flex gap-g2">
          <TextInput
            id={id}
            maxLength={LIMITS.slotText}
            placeholder={placeholder}
            value={value}
            onChange={({ target }) => setValue(target.value)}
          />
          <Button type="submit" variant="soft" className="shrink-0">
            {m.common.add}
          </Button>
        </div>
      </Field>
    </form>
  );
}
