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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex h-[24%] items-end justify-center px-4 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:px-10 md:pb-5"
    >
      <div className="dialogue-glass max-w-2xl rounded-2xl px-4 py-2 text-center md:px-6 md:py-3">
        <p className="line-clamp-2 text-xs leading-relaxed text-[#2c332e] sm:text-sm md:text-[15px]">
          {beat.text}
        </p>
      </div>
    </div>
  );
}
