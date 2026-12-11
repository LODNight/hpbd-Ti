import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowCounterClockwiseIcon, SealCheckIcon, XIcon } from '@phosphor-icons/react';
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
    journeyStore.isPaused = true;
    journeyStore.notify();
    return () => {
      journeyStore.isLocked = false;
      journeyStore.isPaused = false;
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

  // Launch offset from Stage 5 carriage door screen position to viewport center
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
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#121826]/48 p-3 backdrop-blur-[3px] [@media(min-height:540px)]:p-8"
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
            animate={{ x: 0, y: 0, scale: 1, rotate: -0.6, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{
              type: 'spring',
              stiffness: 72,
              damping: 16,
              mass: 0.9,
            }}
            className="handwritten-letter relative max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-md border border-[#d6c6ac] px-6 py-2.5 text-center text-[#382f28] [@media(min-height:540px)]:max-w-lg [@media(min-height:540px)]:px-10 [@media(min-height:540px)]:py-7"
          >
            {/* Subtle warm red-ochre wax seal accent */}
            <div className="pointer-events-none absolute left-3.5 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#b96b59]/18 text-[#a45746] [@media(min-height:540px)]:left-4 [@media(min-height:540px)]:top-3.5 [@media(min-height:540px)]:h-7 [@media(min-height:540px)]:w-7">
              <SealCheckIcon size={15} weight="fill" />
            </div>

            <button
              type="button"
              aria-label="Đóng thiệp"
              onClick={handleClose}
              className="absolute right-2.5 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#efe5d4] text-[#594b3e] transition hover:bg-[#e5d8c2] active:scale-95 [@media(min-height:540px)]:right-3 [@media(min-height:540px)]:top-3 [@media(min-height:540px)]:h-8 [@media(min-height:540px)]:w-8"
            >
              <XIcon size={15} weight="regular" />
            </button>

            <p className="font-handwriting-body text-[10px] tracking-[0.08em] text-[#8a755e] [@media(min-height:540px)]:text-[11px]">
              {ENDING_WISH.eyebrow}
            </p>
            <h2 className="font-handwriting-title mt-0.5 text-2xl font-semibold leading-tight text-[#332922] [@media(min-height:540px)]:mt-1 [@media(min-height:540px)]:text-4xl">
              {ENDING_WISH.title}
            </h2>
            <div className="mx-auto my-1 h-px w-14 bg-[#cbb89b] [@media(min-height:540px)]:my-2 [@media(min-height:540px)]:w-16" />

            <div className="font-handwriting-body space-y-1 text-left text-[12px] leading-[1.45] text-[#3e342c] [@media(min-height:540px)]:space-y-3 [@media(min-height:540px)]:text-[16px] [@media(min-height:540px)]:leading-[1.85]">
              {indexedLines.map((words, lineIdx) => (
                <p key={lineIdx} className="leading-[1.45] [@media(min-height:540px)]:leading-[1.85]">
                  {words.map(({ word, idx }) => (
                    <motion.span
                      key={idx}
                      data-word-index={idx}
                      initial={
                        reduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 3, filter: 'blur(3px)' }
                      }
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{
                        delay: reduceMotion ? 0 : 0.6 + idx * 0.068,
                        duration: 0.55,
                        ease: 'easeOut',
                      }}
                      className="mr-[0.3em] inline-block"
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
                delay: reduceMotion ? 0 : 0.8 + totalWords * 0.068,
                duration: 0.6,
              }}
              className="mt-2 flex flex-row items-center justify-between gap-2 border-t border-[#e2d5bf] pt-1.5 [@media(min-height:540px)]:mt-4 [@media(min-height:540px)]:gap-3 [@media(min-height:540px)]:pt-3"
            >
              <span className="font-handwriting-title text-lg text-[#6e5a49] [@media(min-height:540px)]:text-2xl">
                {ENDING_WISH.signature}
              </span>
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#4e6b5b] px-3.5 py-1 text-[11.5px] font-medium text-[#faf6ef] transition hover:bg-[#3f594b] active:scale-95 [@media(min-height:540px)]:px-4 [@media(min-height:540px)]:py-1.5 [@media(min-height:540px)]:text-xs"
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
