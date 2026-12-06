import { Language, toAssameseDigits } from '../data/festivalData';
import { useLiveVisitorPresence } from '../hooks/useVisitorTracking';

interface PublicLiveVisitorBadgeProps {
  lang: Language;
  enabled: boolean;
}

export function PublicLiveVisitorBadge({ lang, enabled }: PublicLiveVisitorBadgeProps) {
  const { liveCount } = useLiveVisitorPresence(enabled);

  if (!enabled || liveCount <= 0) {
    return null;
  }

  const countText = lang === 'as' ? toAssameseDigits(liveCount) : String(liveCount);

  return (
    <div
      className="fixed bottom-4 left-4 z-30 pointer-events-none select-none inline-flex items-center gap-2 border border-[#d3a347]/45 bg-[#140d0b]/92 px-3 py-1.5 text-[11px] tracking-wide text-[#efe5ce] shadow-lg backdrop-blur-sm transform-gpu will-change-transform"
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span className="font-medium tabular-nums">
        {lang === 'as'
          ? `বৰ্তমান ${countText} জন দৰ্শকে চাই আছে`
          : `${countText} ${liveCount === 1 ? 'person' : 'people'} viewing now`}
      </span>
    </div>
  );
}
