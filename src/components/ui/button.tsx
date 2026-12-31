import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex max-w-full items-center justify-center gap-g2 rounded-control text-center leading-snug font-bold transition-[background-color,opacity,scale] duration-120 active:scale-[0.97] active:opacity-90 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        /** 濃いボタンは1画面に1つ */
        default: 'bg-main text-sub disabled:bg-track disabled:text-muted',
        outline: 'border border-line bg-paper',
        paper: 'bg-paper',
        soft: 'bg-soft',
        quiet: 'text-muted',
        /** 下の帯の、次にすること。まだ押せない理由があるときは dim にする */
        dock: 'bg-accent text-main disabled:bg-muted disabled:text-sub',
        dim: 'bg-muted text-sub',
        /** 下の帯の、もう1つの操作 */
        ghost: 'text-sub',
      },
      size: {
        default: 'min-h-12 px-4 py-2',
        lg: 'min-h-[3.4375rem] px-g4 py-2',
        sm: 'min-h-11 px-4 py-2 text-note',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : 'button';
  return (
    <Component
      {...props}
      {...(asChild ? {} : { type })}
      className={cn(buttonVariants({ variant, size }), className)}
    />
  );
}
