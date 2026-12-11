import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { journeyStore } from '../engine/journeyStore';

export function OpeningHint() {
  const [hasStarted, setHasStarted] = useState(journeyStore.hasStarted);

  useEffect(() => {
    return journeyStore.subscribe(() => {
      setHasStarted(journeyStore.hasStarted);
    });
  }, []);

  return (
    <AnimatePresence>
      {!hasStarted && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="pointer-events-none fixed inset-x-0 top-[14%] z-20 flex justify-center px-6"
        >
          <div className="dialogue-glass inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-[#2c332e]">
            <ArrowLeftIcon size={16} weight="regular" className="animate-pulse text-[#557566]" />
            <span>Kéo sang trái để bắt đầu câu chuyện</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
