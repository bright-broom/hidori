'use client';
import { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  Check,
  KeyRound,
  Pencil,
  Trash2,
} from 'lucide-react';
import { DatePicker } from '@/components/date-picker';
import { AddField, AddTime, OptionFields } from '@/components/options';
import { Dock, Screen, useCopy } from '@/components/shell';
import {
  Actions,
  Button,
  PageTitle,
  Panel,
  RowButton,
  SectionTitle,
  StageInput,
  Warning,
} from '@/components/ui';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import { newId } from '@/lib/crypto';
import { compareSlots } from '@/lib/domain/plan';
import { firstDate } from '@/lib/domain/time';
import { LIMITS, type Slot } from '@/lib/domain/types';
import { commonTime } from '@/components/slots';
import { useRepeat } from './repeat';
import type { EventProps } from './types';

export function SettingsView({
  data,
  show,
  adminLink,
  onDelete,
}: EventProps & { adminLink: () => string; onDelete: () => Promise<unknown> }) {
  const { messages: m, t, fullDay } = useI18n();
  const confirm = useConfirm();
  const copy = useCopy();
  const repeat = useRepeat();
  const { plan, answers } = data;
  return (
    <Screen
      stage={
        <PageTitle event={plan.title} title={m.settings.title}>
          {m.settings.lead}
        </PageTitle>
      }
      dock={
        <Dock>
          <Button
            variant="dock"
            size="lg"
            onClick={() => show(plan.decided ? 'decided' : 'result')}
          >
            <ArrowLeft className="size-[1.125rem]" aria-hidden="true" />
            {plan.decided ? m.steps.decided : m.people.back}
          </Button>
        </Dock>
      }
    >
      <Panel className="pt-g2">
        {!plan.decided && (
          <RowButton
            icon={CalendarDays}
            title={m.settings.slots}
            note={m.settings.slotsNote}
            onClick={() => show('slots')}
          />
        )}
        <RowButton
          icon={Pencil}
          title={m.settings.details}
          note={
            plan.deadline
              ? t(m.create.until, { day: fullDay(plan.deadline) })
              : m.settings.noDeadline
          }
          onClick={() => show('details')}
        />
        <RowButton
          icon={CalendarPlus}
          title={m.repeat.title}
          note={m.repeat.note}
          onClick={() => void repeat(plan, data.hidden)}
        />
      </Panel>
      <Panel className="flex flex-col gap-g3">
        <SectionTitle title={m.settings.device} />
        <p className="text-note text-muted">{m.settings.deviceNote}</p>
        <Actions>
          <Button variant="outline" onClick={() => void copy(adminLink())}>
            <KeyRound className="size-[1.125rem]" aria-hidden="true" />
            {m.settings.copy}
          </Button>
        </Actions>
      </Panel>
      <Panel className="pt-g2">
        <RowButton
          icon={Trash2}
          title={m.settings.remove}
          note={m.settings.removeNote}
          onClick={async () => {
            const accepted = await confirm({
              title: t(m.settings.removeTitle, { title: plan.title }),
              text: t(m.settings.removeText, { count: answers.length }),
              action: m.common.remove,
            });
            if (accepted) await onDelete();
          }}
        />
      </Panel>
    </Screen>
  );
}

function SaveDock({
  info,
  disabled,
  onCancel,
  onSave,
}: {
  info?: string;
  disabled: boolean;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { messages: m } = useI18n();
  return (
    <Dock info={info}>
      <Button variant="ghost" size="lg" onClick={onCancel}>
        {m.common.cancel}
      </Button>
      <Button variant="dock" size="lg" disabled={disabled} onClick={onSave}>
        <Check className="size-[1.125rem]" aria-hidden="true" />
        {m.common.save}
      </Button>
    </Dock>
  );
}

/** 候補を直す。回答が集まったあとは、何が起きるかを保存の前に知らせる */
export function EditSlots({ data, show, change }: EventProps) {
  const { messages: m, t, slot: slotName } = useI18n();
  const { plan, answers } = data;
  // 開いている間に回答が届いても、直している途中の内容は変えない
  const [original] = useState(plan.slots);
  const [slots, setSlots] = useState<readonly Slot[]>(plan.slots);
  const [times, setTimes] = useState<readonly string[]>([commonTime(plan.slots) ?? '19:00']);
  const [saving, setSaving] = useState(false);
  const removed = original.filter(({ id }) => !slots.some((slot) => slot.id === id));
  const added = slots.filter(({ id }) => !original.some((slot) => slot.id === id));
  /** 番号が同じまま、日時を変えた候補。回答は引き継ぐ */
  const moved = slots.flatMap((slot) => {
    const before = original.find(({ id }) => id === slot.id);
    return before && compareSlots(before, slot) ? [{ before, slot }] : [];
  });
  const unchanged = JSON.stringify(slots) === JSON.stringify(original);
  const warned = answers.length > 0 && removed.length + added.length + moved.length > 0;
  return (
    <Screen
      smile={Math.min(slots.length, 4) / 4}
      stage={
        <PageTitle event={plan.title} title={m.edit.title}>
          {m.edit.lead}
        </PageTitle>
      }
      dock={
        <SaveDock
          info={
            warned
              ? t(m.edit.warning, { count: answers.length })
              : t(m.create.slots, { count: slots.length })
          }
          disabled={!slots.length || unchanged || saving}
          onCancel={() => show('settings')}
          onSave={async () => {
            setSaving(true);
            if (await change({ ...plan, slots })) show('result');
            else setSaving(false);
          }}
        />
      }
    >
      <DatePicker
        slots={slots}
        times={times}
        original={original}
        onSlots={setSlots}
        onTimes={setTimes}
      />
      {warned && (
        <Warning title={t(m.edit.warning, { count: answers.length })}>
          {[
            {
              items: moved.map(({ before, slot }) => `${slotName(before)} → ${slotName(slot)}`),
              text: m.edit.moved,
            },
            { items: removed.map(slotName), text: m.edit.removed },
            { items: added.map(slotName), text: m.edit.added },
          ].map(
            ({ items, text }) =>
              items.length > 0 && (
                <p key={text} className="text-note">
                  <strong className="me-g2">{items.join(m.common.separator)}</strong>
                  {text}
                </p>
              ),
          )}
        </Warning>
      )}
      <Panel className="flex flex-col gap-g4">
        <AddTime id="edit-time" onAdd={(time) => setTimes([...new Set([...times, time])])} />
        <AddField
          id="edit-text"
          label={m.options.text}
          placeholder={m.options.textPlaceholder}
          onAdd={(text) => {
            if (slots.length < LIMITS.slots)
              setSlots([...slots, { id: newId(), date: '', time: '', text }]);
          }}
        />
      </Panel>
    </Screen>
  );
}
export function EditDetails({ data, show, change }: EventProps) {
  const { messages: m } = useI18n();
  const { plan } = data;
  const [value, setValue] = useState({
    title: plan.title,
    deadline: plan.deadline,
    minutes: plan.minutes,
    expected: plan.expected,
    memo: plan.memo,
    hidden: data.hidden,
  });
  const [saving, setSaving] = useState(false);
  return (
    <Screen
      stage={
        <>
          <PageTitle small event={plan.title} title={m.edit.details}>
            {m.edit.lead}
          </PageTitle>
          <StageInput
            label={m.create.name}
            id="edit-title"
            className="mt-g2"
            maxLength={LIMITS.title}
            placeholder={m.create.name}
            value={value.title}
            onChange={({ target }) => setValue({ ...value, title: target.value })}
          />
        </>
      }
      dock={
        <SaveDock
          disabled={!value.title.trim() || saving}
          onCancel={() => show('settings')}
          onSave={async () => {
            setSaving(true);
            const { hidden, ...rest } = value;
            const next = { ...rest, title: rest.title.trim(), memo: rest.memo.trim() };
            if (await change({ ...plan, ...next }, hidden)) show('settings');
            else setSaving(false);
          }}
        />
      }
    >
      <OptionFields
        value={value}
        first={firstDate(plan.slots)}
        locked={data.hidden && data.answers.length > 0}
        onChange={(patch) => setValue({ ...value, ...patch })}
      />
    </Screen>
  );
}
