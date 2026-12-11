import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { OPENING_GREETING } from '../data/journey';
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
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="pointer-events-none fixed inset-x-0 top-[4%] z-20 flex flex-col items-center gap-2 px-4 [@media(min-height:540px)]:top-[8%] [@media(min-height:540px)]:gap-3"
        >
          <div className="dialogue-glass max-w-lg rounded-2xl px-4 py-2.5 text-center text-[#2c332e] [@media(min-height:540px)]:px-6 [@media(min-height:540px)]:py-4">
            <div className="space-y-1 text-[11.5px] leading-snug [@media(min-height:540px)]:space-y-1.5 [@media(min-height:540px)]:text-[14px] [@media(min-height:540px)]:leading-relaxed">
              {OPENING_GREETING.lines.map((line, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'font-serif-story text-[13px] font-semibold text-[#3f5949] [@media(min-height:540px)]:text-base'
                      : idx === OPENING_GREETING.lines.length - 1
                        ? 'font-medium text-[#4a6554]'
                        : ''
                  }
                >
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div className="dialogue-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-[#2c332e] [@media(min-height:540px)]:px-5 [@media(min-height:540px)]:py-2 [@media(min-height:540px)]:text-sm">
            <ArrowLeftIcon size={15} weight="regular" className="animate-pulse text-[#557566]" />
            <span>{OPENING_GREETING.hint}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
