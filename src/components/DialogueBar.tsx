import { useEffect, useState } from 'react';
import { getDialogueAtProgress, journeyStore } from '../engine/journeyStore';
import type { DialogueBeat } from '../data/journey';

export function DialogueBar() {
  const [beat, setBeat] = useState<DialogueBeat | null>(() =>
    getDialogueAtProgress(journeyStore.progress)
  );
  const [endingOpen, setEndingOpen] = useState(journeyStore.endingTriggered);

  useEffect(() => {
    const sync = () => {
      setBeat(getDialogueAtProgress(journeyStore.progress));
      setEndingOpen(journeyStore.endingTriggered);
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  if (!beat || endingOpen) return null;

  return (
    <div
      data-testid="dialogue-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-center px-12 pt-[max(0.55rem,env(safe-area-inset-top))] md:px-16 md:pt-4"
    >
      <div className="dialogue-glass max-w-2xl rounded-2xl px-4 py-1.5 text-center md:px-6 md:py-2.5">
        <p className="line-clamp-2 text-xs leading-relaxed text-[#2c332e] sm:text-sm md:text-[15px]">
          {beat.text}
        </p>
      </div>
    </div>
  );
}
