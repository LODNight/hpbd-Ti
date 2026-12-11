import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowCounterClockwiseIcon, EnvelopeOpenIcon, SealCheckIcon, XIcon } from '@phosphor-icons/react';
import { ENDING_WISH } from '../data/journey';
import { journeyStore } from '../engine/journeyStore';

export function EndingCard({ onReplay }: { onReplay: () => void }) {
  const [phase, setPhase] = useState(journeyStore.endingPhase);
  const [isOpen, setIsOpen] = useState(journeyStore.endingTriggered);
  const [isDismissed, setIsDismissed] = useState(journeyStore.endingDismissed);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      setPhase(journeyStore.endingPhase);
      setIsOpen(journeyStore.endingTriggered);
      setIsDismissed(journeyStore.endingDismissed);
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  const showCornerPrompt = phase === 'letter-ready' && !isOpen && !isDismissed;
  const showCalmGoodbye = !isOpen && isDismissed;

  return (
    <>
      {/* 1. Quiet station corner folded letter waiting to be tapped */}
      <AnimatePresence>
        {showCornerPrompt && (
          <motion.div
            data-no-drag="true"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="fixed inset-x-0 top-[26%] z-30 flex justify-center px-4 [@media(min-height:540px)]:top-[32%]"
          >
            <button
              type="button"
              data-testid="letter-corner-prompt"
              onClick={() => journeyStore.openFinalLetter()}
              className="handwritten-letter group flex flex-col items-center gap-1.5 rounded-md border border-[#d6c6ac] px-5 py-3 text-center text-[#382f28] transition hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="flex items-center gap-2 text-[#8a614f]">
                <EnvelopeOpenIcon size={18} weight="duotone" className="transition group-hover:scale-110" />
                <span className="font-handwriting-title text-lg font-semibold text-[#332922]">
                  {ENDING_WISH.promptTitle}
                </span>
              </div>
              <span className="rounded-full bg-[#4e6b5b]/12 px-3 py-0.5 text-xs font-medium text-[#3f594b]">
                {ENDING_WISH.promptAction}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Calm final quiet screen after closing the letter */}
      <AnimatePresence>
        {showCalmGoodbye && (
          <motion.div
            data-testid="calm-goodbye-bar"
            data-no-drag="true"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="fixed inset-x-0 top-[24%] z-30 flex justify-center px-4 [@media(min-height:540px)]:top-[30%]"
          >
            <div className="dialogue-glass max-w-md rounded-2xl px-6 py-4 text-center text-[#2c332e]">
              <p className="text-xs text-[#5b655e]">{ENDING_WISH.closingSubtext}</p>
              <p className="font-serif-story mt-1 text-sm font-semibold text-[#2c332e] [@media(min-height:540px)]:text-base">
                {ENDING_WISH.closingMain}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => journeyStore.openFinalLetter()}
                  className="rounded-full border border-[#cbb89b] bg-[#fbf6ec] px-3.5 py-1 text-xs font-medium text-[#4a3e33] transition hover:bg-[#f2e8d6]"
                >
                  Đọc lại lá thư
                </button>
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4e6b5b] px-4 py-1 text-xs font-medium text-[#faf6ef] transition hover:bg-[#3f594b]"
                >
                  <ArrowCounterClockwiseIcon size={13} weight="regular" />
                  <span>{ENDING_WISH.replayLabel}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Full Handwritten Letter */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-no-drag="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d121f]/68 p-3 backdrop-blur-[3px] [@media(min-height:540px)]:p-8"
          >
            <motion.article
              data-testid="ending-card"
              role="dialog"
              aria-modal="true"
              aria-label={ENDING_WISH.title}
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="handwritten-letter relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-md border border-[#d6c6ac] px-6 py-4 text-left text-[#382f28] [@media(min-height:540px)]:px-10 [@media(min-height:540px)]:py-7"
            >
              <div className="pointer-events-none absolute left-3.5 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#b96b59]/18 text-[#a45746]">
                <SealCheckIcon size={14} weight="fill" />
              </div>

              <button
                type="button"
                aria-label="Đóng thiệp"
                onClick={() => journeyStore.closeFinalLetter()}
                className="sticky float-right right-0 top-0 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#efe5d4] text-[#594b3e] transition hover:bg-[#e5d8c2] active:scale-95"
              >
                <XIcon size={15} weight="regular" />
              </button>

              <div className="text-center">
                <p className="font-handwriting-body text-[10px] tracking-[0.08em] text-[#8a755e] [@media(min-height:540px)]:text-[11px]">
                  {ENDING_WISH.eyebrow}
                </p>
                <h2 className="font-handwriting-title mt-0.5 text-2xl font-semibold leading-tight text-[#332922] [@media(min-height:540px)]:mt-1 [@media(min-height:540px)]:text-4xl">
                  {ENDING_WISH.title}
                </h2>
                <div className="mx-auto my-2 h-px w-16 bg-[#cbb89b]" />
              </div>

              <div className="font-handwriting-body space-y-2 text-[12.5px] leading-[1.6] text-[#3e342c] [@media(min-height:540px)]:space-y-2.5 [@media(min-height:540px)]:text-[15px] [@media(min-height:540px)]:leading-[1.8]">
                {ENDING_WISH.preTimestampLines.map((line, i) => (
                  <p key={`pre-${i}`}>{line}</p>
                ))}

                <div className="py-1 text-center">
                  <span className="inline-block border-y border-[#d6c6ac] px-3 py-0.5 text-[11px] font-semibold tracking-[0.14em] text-[#7a614b]">
                    {ENDING_WISH.timestamp}
                  </span>
                </div>

                {ENDING_WISH.lines.map((line, lineIdx) => (
                  <motion.p
                    key={lineIdx}
                    data-letter-line={lineIdx}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: reduceMotion ? 0 : 0.15 + lineIdx * 0.08,
                      duration: 0.45,
                      ease: 'easeOut',
                    }}
                  >
                    {line}
                  </motion.p>
                ))}
              </div>

              <p className="font-handwriting-title mt-3 text-right text-xl text-[#6e5a49] [@media(min-height:540px)]:text-2xl">
                {ENDING_WISH.signature}
              </p>

              {/* Section 6.4 Final quiet closing */}
              <div className="mt-4 flex flex-col items-center gap-2 border-t border-[#e2d5bf] pt-3 text-center">
                <p className="text-[11.5px] text-[#6d5d4e]">{ENDING_WISH.closingSubtext}</p>
                <p className="font-serif-story text-xs font-semibold text-[#332922] [@media(min-height:540px)]:text-sm">
                  {ENDING_WISH.closingMain}
                </p>
                <button
                  type="button"
                  onClick={onReplay}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#4e6b5b] px-4 py-1.5 text-xs font-medium text-[#faf6ef] transition hover:bg-[#3f594b] active:scale-95"
                >
                  <ArrowCounterClockwiseIcon size={14} weight="regular" />
                  <span>{ENDING_WISH.replayLabel}</span>
                </button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
