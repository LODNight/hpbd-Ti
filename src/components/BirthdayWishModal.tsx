import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRightIcon, SparkleIcon, XIcon } from '@phosphor-icons/react';
import { BIRTHDAY_WISH } from '../data/journey';
import { journeyStore } from '../engine/journeyStore';

export function BirthdayWishModal() {
  const [isOpen, setIsOpen] = useState(journeyStore.birthdayCardOpen);
  const [showReopenPill, setShowReopenPill] = useState(
    () =>
      journeyStore.activeStageId === 'birthday' &&
      journeyStore.birthdayCardDismissed &&
      !journeyStore.birthdayCardOpen
  );
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      setIsOpen(journeyStore.birthdayCardOpen);
      setShowReopenPill(
        journeyStore.activeStageId === 'birthday' &&
          journeyStore.birthdayCardDismissed &&
          !journeyStore.birthdayCardOpen
      );
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  return (
    <>
      <AnimatePresence>
        {showReopenPill && !isOpen && (
          <motion.button
            type="button"
            data-no-drag="true"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            onClick={() => journeyStore.openBirthdayCard()}
            className="dialogue-glass fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#4a3b2c] transition hover:scale-105 active:scale-95"
          >
            <SparkleIcon size={14} weight="fill" className="text-[#c99b5b]" />
            <span>Đọc lại lời chúc sinh nhật</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-no-drag="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#14192a]/52 p-3 backdrop-blur-[3px] [@media(min-height:540px)]:p-8"
          >
            <motion.article
              data-testid="birthday-wish-card"
              role="dialog"
              aria-modal="true"
              aria-label={BIRTHDAY_WISH.title}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="handwritten-letter relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-md border border-[#d6c6ac] px-6 py-3.5 text-center text-[#382f28] [@media(min-height:540px)]:px-9 [@media(min-height:540px)]:py-7"
            >
              <button
                type="button"
                aria-label="Đóng lời chúc sinh nhật"
                onClick={() => journeyStore.closeBirthdayCard(false)}
                className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#efe5d4] text-[#594b3e] transition hover:bg-[#e5d8c2] active:scale-95"
              >
                <XIcon size={15} weight="regular" />
              </button>

              <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#8a755e] [@media(min-height:540px)]:text-[11px]">
                <SparkleIcon size={12} weight="fill" className="text-[#c99b5b]" />
                <span>{BIRTHDAY_WISH.eyebrow}</span>
              </div>

              <h2 className="font-handwriting-title mt-0.5 text-2xl font-semibold text-[#332922] [@media(min-height:540px)]:mt-1 [@media(min-height:540px)]:text-4xl">
                {BIRTHDAY_WISH.title}
              </h2>
              <div className="mx-auto my-1.5 h-px w-14 bg-[#cbb89b] [@media(min-height:540px)]:my-2.5" />

              <div className="font-handwriting-body space-y-1.5 text-left text-[12px] leading-[1.5] text-[#3e342c] [@media(min-height:540px)]:space-y-2.5 [@media(min-height:540px)]:text-[15.5px] [@media(min-height:540px)]:leading-[1.75]">
                {BIRTHDAY_WISH.lines.map((line, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === BIRTHDAY_WISH.lines.length - 1
                        ? 'font-semibold text-[#8c5243]'
                        : ''
                    }
                  >
                    {line}
                  </p>
                ))}
              </div>

              <p className="font-serif-story mt-2.5 text-xs italic text-[#5e5245] [@media(min-height:540px)]:mt-3.5 [@media(min-height:540px)]:text-sm">
                {BIRTHDAY_WISH.transitionLine}
              </p>

              <div className="mt-2.5 flex justify-end border-t border-[#e2d5bf] pt-2 [@media(min-height:540px)]:mt-4 [@media(min-height:540px)]:pt-3">
                <button
                  type="button"
                  onClick={() => journeyStore.closeBirthdayCard(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#4e6b5b] px-4 py-1.5 text-xs font-medium text-[#faf6ef] transition hover:bg-[#3f594b] active:scale-95 [@media(min-height:540px)]:px-5 [@media(min-height:540px)]:py-2"
                >
                  <span>{BIRTHDAY_WISH.continueLabel}</span>
                  <ArrowRightIcon size={14} weight="bold" />
                </button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
