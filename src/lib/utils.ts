import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['note', 'head', 'title', 'hero', 'mega'],
      radius: ['control', 'inner', 'panel'],
      spacing: ['g1', 'g2', 'g3', 'g4', 'g5'],
    },
  },
});
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
