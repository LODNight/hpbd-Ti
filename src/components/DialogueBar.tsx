import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getDialogueAtProgress, journeyStore } from '../engine/journeyStore';
import type { DialogueBeat } from '../data/journey';

export function DialogueBar() {
  const [beat, setBeat] = useState<DialogueBeat | null>(() =>
    getDialogueAtProgress(journeyStore.progress)
  );
  const [endingOpen, setEndingOpen] = useState(journeyStore.endingTriggered);
  const [atStationCard, setAtStationCard] = useState(
    () =>
      Boolean(journeyStore.activeStationId) &&
      journeyStore.stationPhase === 'idle' &&
      !journeyStore.stationOverlayDismissed
  );
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      setBeat(getDialogueAtProgress(journeyStore.progress));
      setEndingOpen(journeyStore.endingTriggered);
      setAtStationCard(
        Boolean(journeyStore.activeStationId) &&
          (journeyStore.stationPhase === 'idle' ||
            (journeyStore.stationPhase === 'arriving' && Math.abs(journeyStore.velocity) < 0.0018)) &&
          !journeyStore.stationOverlayDismissed
      );
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  if (!beat || endingOpen || atStationCard) return null;

  const isTransition = beat.variant === 'transition';

  return (
    <div
      data-testid="dialogue-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-center px-12 pt-[max(0.5rem,env(safe-area-inset-top))] md:px-16 md:pt-4"
    >
      <div className="dialogue-glass max-w-2xl rounded-2xl px-4 py-1.5 text-center md:px-6 md:py-2.5">
        <AnimatePresence mode="wait">
          <motion.p
            key={beat.id}
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4, filter: 'blur(3px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, filter: 'blur(2px)' }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={`line-clamp-3 text-xs leading-relaxed sm:text-sm md:text-[15px] ${
              isTransition
                ? 'font-serif-story italic font-medium text-[#4d6355]'
                : 'text-[#2c332e]'
            }`}
          >
            {beat.text}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
