import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowCounterClockwiseIcon, XIcon } from '@phosphor-icons/react';
import { ENDING_WISH } from '../data/journey';
import { journeyStore } from '../engine/journeyStore';

export function EndingCard({ onReplay }: { onReplay: () => void }) {
  const [isOpen, setIsOpen] = useState(journeyStore.endingTriggered);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      setIsOpen(journeyStore.endingTriggered);
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    journeyStore.isLocked = true;
    journeyStore.notify();
    return () => {
      journeyStore.isLocked = false;
      journeyStore.notify();
    };
  }, [isOpen]);

  const indexedLines = useMemo(() => {
    let cursor = 0;
    return ENDING_WISH.lines.map((line) => {
      const words = line.trim().split(/\s+/).map((word) => {
        const idx = cursor++;
        return { word, idx };
      });
      return words;
    });
  }, []);

  const totalWords = useMemo(
    () => indexedLines.reduce((acc, line) => acc + line.length, 0),
    [indexedLines]
  );

  const handleClose = () => {
    journeyStore.endingTriggered = false;
    journeyStore.endingDismissed = true;
    journeyStore.isLocked = false;
    journeyStore.notify();
  };

  // Compute launch offset from Stage 5 carriage door screen position to viewport center
  const vw = typeof window !== 'undefined' ? window.innerWidth : 844;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 390;
  const startX = journeyStore.doorScreenPos.x - vw / 2;
  const startY = journeyStore.doorScreenPos.y - vh / 2;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-no-drag="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#121826]/45 p-4 backdrop-blur-[3px] md:p-8"
        >
          <motion.article
            data-testid="ending-card"
            role="dialog"
            aria-modal="true"
            aria-label={ENDING_WISH.title}
            initial={
              reduceMotion
                ? { opacity: 0, scale: 0.96 }
                : { x: startX, y: startY, scale: 0.14, rotate: -14, opacity: 0 }
            }
            animate={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{
              type: 'spring',
              stiffness: 75,
              damping: 16,
              mass: 0.9,
            }}
            className="paper-card relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#d9ceb8] px-5 py-3.5 text-center text-[#2c332e] md:px-9 md:py-6"
          >
            <button
              type="button"
              aria-label="Đóng thiệp"
              onClick={handleClose}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#efe8da] text-[#4b544e] transition hover:bg-[#e5dcc9] active:scale-95"
            >
              <XIcon size={16} weight="regular" />
            </button>

            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#7a6850]">
              {ENDING_WISH.eyebrow}
            </p>
            <h2 className="font-serif-story mt-1 text-lg font-medium text-[#2c332e] md:text-2xl">
              {ENDING_WISH.title}
            </h2>
            <div className="mx-auto my-2 h-px w-12 bg-[#cbbda5]" />

            <div className="space-y-1.5 text-left text-xs leading-relaxed text-[#3c453f] sm:text-[13px] md:space-y-2.5 md:text-[15px]">
              {indexedLines.map((words, lineIdx) => (
                <p key={lineIdx} className="leading-relaxed">
                  {words.map(({ word, idx }) => (
                    <motion.span
                      key={idx}
                      data-word-index={idx}
                      initial={
                        reduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 4, filter: 'blur(4px)' }
                      }
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{
                        delay: reduceMotion ? 0 : 0.65 + idx * 0.065,
                        duration: 0.55,
                        ease: 'easeOut',
                      }}
                      className="mr-[0.28em] inline-block"
                    >
                      {word}
                    </motion.span>
                  ))}
                </p>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                delay: reduceMotion ? 0 : 0.8 + totalWords * 0.065,
                duration: 0.6,
              }}
              className="mt-4 flex flex-col items-center gap-3 border-t border-[#e5dccb] pt-3.5 sm:flex-row sm:justify-between"
            >
              <span className="font-serif-story text-xs italic text-[#6d6253]">
                {ENDING_WISH.signature}
              </span>
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4e6b5b] px-4 py-1.5 text-xs font-medium text-[#faf6ef] transition hover:bg-[#3f594b] active:scale-95"
              >
                <ArrowCounterClockwiseIcon size={14} weight="regular" />
                <span>{ENDING_WISH.replayLabel}</span>
              </button>
            </motion.div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
