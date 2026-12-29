'use client';
import { useState } from 'react';
import { Button, Choices, Field, Panel, TextArea, TextInput } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { addDays, today } from '@/lib/domain/time';
import { LIMITS } from '@/lib/domain/types';

type Values = { deadline: string; expected?: number; minutes: number; memo: string };
/** 期限・人数・所要時間・メモ。作るときと直すときで同じものを使う */
export function OptionFields({
  value,
  first,
  onChange,
}: {
  value: Values;
  /** いちばん早い候補の日 */
  first: string;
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
export function AddField({
  id,
  label,
  type = 'text',
  placeholder,
  onAdd,
}: {
  id: string;
  label: string;
  type?: 'text' | 'time';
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
            type={type}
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
