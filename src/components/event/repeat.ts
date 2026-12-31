import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import { today } from '@/lib/domain/time';
import type { Plan } from '@/lib/domain/types';
import { loadDraft, repeatDraft, saveDraft } from '@/lib/store';

/** 前の日程と同じ内容で、次の日程を作り始める。前の日程は変えない */
export function useRepeat(): (plan: Plan, hidden: boolean) => Promise<void> {
  const { messages: m, t, href } = useI18n();
  const confirm = useConfirm();
  const router = useRouter();
  return async (plan, hidden) => {
    const draft = loadDraft();
    if (draft && (draft.title.trim() || draft.slots.length)) {
      const accepted = await confirm({
        title: m.repeat.confirmTitle,
        text: draft.title.trim()
          ? t(m.repeat.confirmText, { title: draft.title.trim() })
          : m.repeat.confirmDates,
        action: m.repeat.confirmAction,
      });
      if (!accepted) return;
    }
    saveDraft(repeatDraft(plan, today(), hidden));
    toast.success(m.repeat.done);
    router.push(href('/'));
  };
}
