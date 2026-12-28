import type { ReactNode } from 'react';
import { mark } from '@/design/mark';
import { cn } from '@/lib/utils';

/** アプリの印。mood で表情を変え、bare なら柚子色の面にそのまま置く（寸法は design/mark.ts） */
export function BrandIcon({
  mood = 'smile',
  bare = false,
  className,
}: {
  mood?: 'smile' | 'sad' | 'wait';
  bare?: boolean;
  className?: string;
}) {
  const sad = mood === 'sad';
  const { eyes } = mark;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-[2.125rem] shrink-0 items-center justify-center',
        !bare && 'rounded-[22%] bg-accent',
        className,
      )}
    >
      <svg viewBox={mark.viewBox} className={cn('fill-main', bare ? 'size-full' : 'size-[61.8%]')}>
        <g className="stroke-main" strokeWidth={mark.edge} strokeLinejoin="round">
          <path d={sad ? mark.topSad : mark.top} />
          <path d={sad ? mark.bottomSad : mark.bottom} />
        </g>
        <g className={cn('fill-accent', mood === 'wait' && 'blink')}>
          {eyes.x.map((x) => (
            <circle key={x} cx={x} cy={eyes.y} r={eyes.r} />
          ))}
        </g>
      </svg>
    </span>
  );
}

/**
 * いちばん大事な日付のカード。印と同じ、ほほえみの線で上下に分ける。
 * decided のときだけ、とじ穴（目）を付ける。日が決まると、カードがほほえむ。
 */
export function DateCard({
  decided = false,
  children,
  footer,
  className,
}: {
  decided?: boolean;
  children: ReactNode;
  footer: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('relative min-w-0 overflow-hidden rounded-panel bg-accent', className)}>
      {decided && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-g3 flex justify-center gap-g5 lg:gap-12"
        >
          <span className="size-g3 rounded-full bg-canvas lg:size-g4" />
          <span className="size-g3 rounded-full bg-canvas lg:size-g4" />
        </span>
      )}
      <div className={cn('px-g4 lg:px-g5', decided ? 'pt-g5 lg:pt-14' : 'pt-g4 lg:pt-g5')}>
        {children}
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 34"
        preserveAspectRatio="none"
        className="block h-g5 w-full fill-none stroke-canvas lg:h-12"
      >
        <path d="M-1 5Q50 53 101 5" strokeWidth="6" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="px-g4 pt-g1 pb-g4 lg:px-g5 lg:pb-g5">{footer}</div>
    </section>
  );
}
