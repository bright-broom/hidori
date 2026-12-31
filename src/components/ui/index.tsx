'use client';
import { useState } from 'react';
import type { ComponentProps, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { ChevronRight, Circle, Star, Triangle, X, type LucideIcon } from 'lucide-react';
import { personColor } from '@/design/theme';
import { characters } from '@/lib/characters';
import type { Mark } from '@/lib/domain/types';
import { cn } from '@/lib/utils';

export { Button } from './button';
export { Sheet } from './sheet';

/** 白い紙の上の1区切り。枠を重ねず、線と余白で分ける。card は、柚子色の面に置く白い札 */
export function Panel({
  tone = 'plain',
  className,
  ...props
}: ComponentProps<'section'> & { tone?: 'plain' | 'card' | 'accent' }) {
  return (
    <section
      {...props}
      className={cn(
        'min-w-0',
        tone === 'plain' && 'border-t border-soft pt-g4 first:border-t-0 first:pt-0',
        tone === 'card' && 'rounded-panel bg-paper p-g4',
        tone === 'accent' && 'rounded-panel bg-accent p-g4',
        className,
      )}
    />
  );
}
/** 画面の見出し。何をする画面かを最初に伝える。small は、主役がほかにある画面で使う */
export function PageTitle({
  event,
  title,
  small = false,
  children,
}: {
  event?: string;
  title: string;
  small?: boolean;
  children?: ReactNode;
}) {
  return (
    <div>
      {event && <p className="text-note font-bold wrap-anywhere">{event}</p>}
      <h1
        className={cn(
          'font-extrabold tracking-tight wrap-anywhere',
          small ? 'text-head' : 'text-title lg:text-[2.75rem]',
        )}
      >
        {title}
      </h1>
      {children && <p className="mt-g1 text-note">{children}</p>}
    </div>
  );
}
export function SectionTitle({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-g3">
      <h2 className="text-head font-extrabold">{title}</h2>
      {note && <span className="shrink-0 text-note text-muted">{note}</span>}
    </div>
  );
}
/** 名前の頭文字。index（回答の順）で色を決め、どの画面でも同じ人を同じ色で示す */
export function Avatar({
  name,
  index,
  className,
}: {
  name: string;
  index: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: personColor(index) }}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full text-[0.6875rem] leading-none font-bold',
        className,
      )}
    >
      {characters(name)[0]}
    </span>
  );
}
type Person = { name: string; index: number };
/** 重ねて見せる人の列。多いときは「+14」にまとめる */
export function Crowd({ people, max = 5 }: { people: readonly Person[]; max?: number }) {
  const shown = people.length > max ? people.slice(0, max - 1) : people;
  const ring = 'size-8 border-2 border-accent text-note';
  return (
    <span aria-hidden="true" className="flex -space-x-1.5">
      {shown.map(({ name, index }) => (
        <Avatar key={index} name={name} index={index} className={ring} />
      ))}
      {people.length > shown.length && (
        <span
          className={cn(
            'flex items-center justify-center rounded-full bg-main leading-none font-bold text-sub',
            ring,
          )}
        >
          +{people.length - shown.length}
        </span>
      )}
    </span>
  );
}
const markIcons: Record<Mark, LucideIcon> = { 2: Circle, 1: Triangle, 0: X };
export function MarkIcon({ mark, className }: { mark: Mark; className?: string }) {
  const Icon = markIcons[mark];
  return <Icon className={cn('size-3.5', className)} strokeWidth={3.4} aria-hidden="true" />;
}
const markStyle: Record<Mark, string> = {
  2: 'bg-main text-sub',
  1: 'bg-accent text-main',
  0: 'bg-no text-main',
};
/** ○△× を1本の切り替えで選ぶ */
export function MarkSwitch({
  label,
  value,
  labels,
  onChange,
}: {
  label: string;
  value: Mark | undefined;
  labels: Record<Mark, string>;
  onChange: (mark: Mark) => void;
}) {
  // 開いたときから選ばれている印は動かさず、押したときだけ応える
  const [lively, setLively] = useState(false);
  return (
    <div
      role="group"
      aria-label={label}
      data-lively={lively || undefined}
      className="group flex w-[61.8%] shrink-0 gap-g1"
    >
      {([2, 1, 0] as const).map((mark) => (
        <button
          key={mark}
          type="button"
          aria-pressed={value === mark}
          aria-label={`${label} ${labels[mark]}`}
          onClick={() => {
            setLively(true);
            onChange(mark);
          }}
          className={cn(
            'flex h-14 flex-1 items-center justify-center rounded-control transition-colors duration-120',
            value === mark ? cn('group-data-lively:pop', markStyle[mark]) : 'bg-canvas text-muted',
          )}
        >
          <MarkIcon mark={mark} className="size-[1.375rem]" />
        </button>
      ))}
    </div>
  );
}
/** 短い選択肢を1本に並べる */
export function Choices<T extends string | number>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onSelect: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 min-[360px]:gap-g1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={selected.includes(option.value)}
          onClick={() => onSelect(option.value)}
          className={cn(
            'min-h-11 min-w-11 flex-auto rounded-full px-1 min-[360px]:px-g2 text-note font-bold whitespace-nowrap transition-colors duration-120',
            selected.includes(option.value) ? 'bg-main text-sub' : 'bg-canvas',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
const fieldStyle =
  'block w-full min-w-0 rounded-control border border-line bg-sub px-3.5 placeholder:text-muted placeholder:text-base placeholder:font-normal focus:border-main focus:bg-paper aria-invalid:border-2 aria-invalid:border-main';
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-g2">
      <label htmlFor={id} className="text-note text-muted">
        {label}
        {hint && <span className="ms-2">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-note font-bold">
          {error}
        </p>
      )}
    </div>
  );
}
export function TextInput({
  strong = false,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { strong?: boolean }) {
  return (
    <input
      {...props}
      className={cn(fieldStyle, 'h-12', strong ? 'text-head font-bold' : 'text-base', className)}
    />
  );
}
/** 柚子色の面に、直接書き込む欄。枠ではなく下線だけにする */
export function StageInput({
  label,
  className,
  children,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-g1 border-b-[3px] border-main focus-within:border-b-[5px] has-aria-invalid:border-dashed',
        className,
      )}
    >
      <label htmlFor={props.id} className="sr-only">
        {label}
      </label>
      <input
        {...props}
        className="h-[3.25rem] min-w-[7.5rem] flex-1 bg-transparent text-head font-extrabold placeholder:font-bold placeholder:text-muted focus-visible:outline-none lg:h-16 lg:text-title"
      />
      {/* 同じ行に置く近道 */}
      {children}
    </div>
  );
}
export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(fieldStyle, 'min-h-[5.5625rem] py-2.5 text-base')} />;
}
/** 次の画面へ進む行 */
export function RowButton({
  title,
  note,
  icon: Icon,
  onClick,
}: {
  title: string;
  note?: string;
  icon?: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[3.4375rem] w-full items-center gap-g3 py-2 text-start leading-normal"
    >
      {Icon && (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-soft">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-bold wrap-anywhere">{title}</span>
        {Icon && note && <span className="block text-note text-muted">{note}</span>}
      </span>
      {!Icon && note && <span className="shrink-0 text-note text-muted">{note}</span>}
      <ChevronRight className="size-[1.125rem]" aria-hidden="true" />
    </button>
  );
}
/** 中身を自由に置ける、開閉する行 */
export function Disclosure({
  open,
  label,
  onToggle,
  children,
}: {
  open: boolean;
  label?: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      onClick={onToggle}
      className="flex min-h-11 w-full min-w-0 items-center gap-g3 text-start"
    >
      {children}
    </button>
  );
}
export function StarButton({
  pressed,
  label,
  onClick,
}: {
  pressed: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className="-me-2.5 flex size-11 shrink-0 items-center justify-center"
    >
      <Star
        className={cn('size-[1.375rem]', pressed ? 'fill-accent' : 'text-muted')}
        strokeWidth={2.2}
        aria-hidden="true"
      />
    </button>
  );
}
/** カレンダーの1日 */
/** 休みの日の色。日曜と祝日は同じ色にする */
export type DayTone = 'sunday' | 'saturday' | '';
const dayTones: Record<DayTone, string> = {
  sunday: 'text-sunday',
  saturday: 'text-saturday',
  '': '',
};
export function DayButton({
  selected,
  label,
  tone = '',
  now = false,
  children,
  ...props
}: Omit<ComponentProps<'button'>, 'className'> & {
  selected: boolean;
  label: string;
  tone?: DayTone;
  /** 今日 */
  now?: boolean;
}) {
  return (
    <button
      {...props}
      type="button"
      aria-pressed={selected}
      aria-label={label}
      className={cn(
        'relative mx-0.5 h-11 rounded-control text-[1.0625rem] select-none disabled:text-line lg:h-16 lg:text-head',
        selected
          ? 'group-data-lively:pop bg-accent pb-[0.5625rem] font-extrabold'
          : cn('font-semibold', dayTones[tone]),
      )}
    >
      {children}
      {selected ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[0.4375rem] mx-auto h-[0.4375rem] w-4 lg:bottom-3 rounded-b-full border-b-[2.5px] border-main"
        />
      ) : (
        now && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-1.5 mx-auto size-1 rounded-full bg-main"
          />
        )
      )}
    </button>
  );
}
export function WeekdayButton({
  label,
  tone = '',
  children,
  onClick,
}: {
  label: string;
  tone?: DayTone;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn('h-11 text-note font-bold', dayTones[tone] || 'text-muted')}
    >
      {children}
    </button>
  );
}
/** 形だけを持たない、日付タイルなどを包む押せる面 */
export function Tap({ className, ...props }: ComponentProps<'button'>) {
  return <button {...props} type="button" className={cn('rounded-control', className)} />;
}
/** すぐに気づいてほしい知らせ */
export function Warning({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-g2 rounded-panel border-2 border-main bg-warn p-[1.1875rem]"
    >
      <strong className="font-extrabold">{title}</strong>
      {children}
    </section>
  );
}
export function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-g2">{children}</div>;
}
