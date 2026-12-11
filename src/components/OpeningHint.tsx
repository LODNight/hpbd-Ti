import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeftIcon, TicketIcon } from '@phosphor-icons/react';
import { OPENING_GREETING } from '../data/journey';
import { journeyStore, type IntroStage } from '../engine/journeyStore';

export function OpeningHint({ onInteract }: { onInteract?: () => void }) {
  const [introStage, setIntroStage] = useState<IntroStage>(() =>
    journeyStore.hasStarted ? 'departed' : journeyStore.introStage
  );
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      setIntroStage(journeyStore.hasStarted ? 'departed' : journeyStore.introStage);
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  const handleTapPointerDown = (x: number, y: number) => {
    downPosRef.current = { x, y };
    suppressNextClickRef.current = false;
    onInteract?.();
  };

  const handleTapPointerUp = (x: number, y: number) => {
    if (!downPosRef.current) return;
    const dist = Math.hypot(x - downPosRef.current.x, y - downPosRef.current.y);
    downPosRef.current = null;
    suppressNextClickRef.current = true;
    if (dist <= 10 && !journeyStore.isDragging) {
      journeyStore.openIntroTicket();
    }
  };

  const handleTapClick = () => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (journeyStore.isDragging) return;
    onInteract?.();
    journeyStore.openIntroTicket();
  };

  return (
    <>
      {/* State 1: Waiting at GA KHỞI HÀNH — invisible drag-safe train tap hitbox + subtle prompt */}
      <AnimatePresence>
        {introStage === 'waiting' && (
          <>
            <button
              type="button"
              data-testid="train-ticket-hitbox"
              aria-label="Chạm vào đoàn tàu để nhận vé"
              onPointerDown={(e) => handleTapPointerDown(e.clientX, e.clientY)}
              onPointerUp={(e) => handleTapPointerUp(e.clientX, e.clientY)}
              onPointerCancel={() => {
                downPosRef.current = null;
              }}
              onClick={handleTapClick}
              className="fixed inset-x-[10%] bottom-[2%] z-20 h-[34%] cursor-pointer bg-transparent focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-[#557566]/60"
            />

            <motion.div
              key="waiting-pill"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="pointer-events-none fixed inset-x-0 top-[10%] z-20 flex justify-center px-4 [@media(min-height:540px)]:top-[14%]"
            >
              <button
                type="button"
                data-testid="waiting-ticket-pill"
                onPointerDown={(e) => handleTapPointerDown(e.clientX, e.clientY)}
                onPointerUp={(e) => handleTapPointerUp(e.clientX, e.clientY)}
                onClick={handleTapClick}
                className="dialogue-glass pointer-events-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-[#2c332e] transition hover:scale-[1.03] active:scale-95 [@media(min-height:540px)]:px-5 [@media(min-height:540px)]:py-2 [@media(min-height:540px)]:text-sm"
              >
                <TicketIcon size={15} weight="duotone" className="animate-pulse text-[#5b7f67]" />
                <span>{OPENING_GREETING.tapHint}</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* State 2: Vintage Storybook Ticket revealed after tapping the train */}
      <AnimatePresence>
        {introStage === 'ticket' && (
          <motion.div
            key="ticket-reveal"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-x-0 top-[3.5%] z-20 flex flex-col items-center gap-2 px-4 [@media(min-height:540px)]:top-[7%] [@media(min-height:540px)]:gap-2.5"
          >
            <article
              data-testid="intro-ticket-card"
              className="paper-card max-h-[54dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#cbbda4] px-5 py-2.5 text-center text-[#2c332e] [@media(min-height:540px)]:px-6 [@media(min-height:540px)]:py-4"
            >
              <div className="mb-1.5 flex items-center justify-center gap-1.5 border-b border-dashed border-[#d6c8b0] pb-1.5 text-[10px] uppercase tracking-[0.14em] text-[#5e7164] [@media(min-height:540px)]:text-[11px]">
                <TicketIcon size={13} weight="fill" className="text-[#5b7f67]" />
                <span>{OPENING_GREETING.ticketEyebrow}</span>
              </div>

              <div className="space-y-1 text-[11.5px] leading-snug [@media(min-height:540px)]:space-y-1.5 [@media(min-height:540px)]:text-[13.5px] [@media(min-height:540px)]:leading-relaxed">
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
            </article>

            <div className="dialogue-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-[#2c332e] [@media(min-height:540px)]:px-5 [@media(min-height:540px)]:py-2 [@media(min-height:540px)]:text-sm">
              <ArrowLeftIcon size={15} weight="regular" className="animate-pulse text-[#557566]" />
              <span>{OPENING_GREETING.hint}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
