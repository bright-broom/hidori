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

/** 目。日が決まったときだけ開く。下の線と合わせて、面の全体が印の顔になる */
export function Eyes() {
  return (
    <div aria-hidden="true" className="flex justify-center gap-[24%] pt-g2 pb-g4 lg:pb-g5">
      <span className="eye size-9 rounded-full bg-paper lg:size-14" />
      <span className="eye size-9 rounded-full bg-paper lg:size-14" />
    </div>
  );
}
/**
 * 柚子色の面と白い紙の境目。印と同じ、ほほえみの線になる。
 * smile（0〜1）は進み具合。日を選ぶ・答えるほど深くなる。
 */
export function Smile({ smile, wide = false }: { smile: number; wide?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn('h-g5 shrink-0 overflow-hidden bg-paper', wide ? 'lg:h-24' : 'lg:hidden')}
    >
      <svg viewBox="0 0 100 34" preserveAspectRatio="none" className="block size-full fill-accent">
        <path
          d="M0 0H100Q50 66 0 0Z"
          className="smile"
          style={{ transform: `scaleY(${0.2 + 0.8 * Math.min(1, Math.max(0, smile))})` }}
        />
      </svg>
    </div>
  );
}
/** 広い画面では、左の面の中に同じ線を引く */
export function SmileLine({ smile }: { smile: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 34"
      preserveAspectRatio="none"
      className="hidden h-28 w-full shrink-0 overflow-visible fill-none stroke-paper lg:block"
    >
      <path
        d="M0 3Q50 61 100 3"
        strokeWidth="14"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="smile"
        style={{ transform: `scaleY(${0.1 + 0.9 * Math.min(1, Math.max(0, smile))})` }}
      />
    </svg>
  );
}
