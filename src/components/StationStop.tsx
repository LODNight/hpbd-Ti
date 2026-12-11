import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRightIcon,
  EnvelopeOpenIcon,
  MapPinIcon,
  SparkleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { CHAPTER_STATIONS } from '../data/journey';
import { journeyStore } from '../engine/journeyStore';

export function StationStop() {
  const [activeStationId, setActiveStationId] = useState(journeyStore.activeStationId);
  const [stationPhase, setStationPhase] = useState(journeyStore.stationPhase);
  const [overlayDismissed, setOverlayDismissed] = useState(journeyStore.stationOverlayDismissed);
  const [isPhotoOpen, setIsPhotoOpen] = useState(journeyStore.isPhotoOpen);
  const [endingTriggered, setEndingTriggered] = useState(journeyStore.endingTriggered);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      setActiveStationId(journeyStore.activeStationId);
      setStationPhase(journeyStore.stationPhase);
      setOverlayDismissed(journeyStore.stationOverlayDismissed);
      setIsPhotoOpen(journeyStore.isPhotoOpen);
      setEndingTriggered(journeyStore.endingTriggered);
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  const station = CHAPTER_STATIONS.find((s) => s.id === activeStationId) ?? null;
  const atStation =
    station !== null &&
    (stationPhase === 'idle' ||
      (stationPhase === 'arriving' && Math.abs(journeyStore.velocity) < 0.0018)) &&
    !isPhotoOpen &&
    !endingTriggered;

  const isBirthday = station?.theme === 'birthday';
  const showCard = atStation && !overlayDismissed;
  const showReopenPill = atStation && overlayDismissed;

  return (
    <>
      <AnimatePresence>
        {showReopenPill && station && (
          <motion.button
            type="button"
            data-no-drag="true"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            onClick={() => journeyStore.reopenStationOverlay()}
            className="dialogue-glass fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#2c332e] transition hover:scale-105 active:scale-95"
          >
            <MapPinIcon size={14} weight="fill" style={{ color: station.accentHex }} />
            <span>{station.stationName}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {showCard && station && (
          <div
            data-no-drag="true"
            className="pointer-events-none fixed inset-x-0 top-[4%] z-30 flex justify-center px-4 [@media(min-height:540px)]:top-[8%]"
          >
            <motion.article
              key={station.id}
              data-testid="station-stop-card"
              data-station-id={station.id}
              aria-label={station.stationName}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className={`pointer-events-auto relative max-h-[58dvh] w-full max-w-lg overflow-y-auto rounded-2xl px-5 py-3 text-left [@media(min-height:540px)]:max-h-[62dvh] [@media(min-height:540px)]:px-7 [@media(min-height:540px)]:py-5 ${
                isBirthday
                  ? 'handwritten-letter border border-[#d6c6ac] text-[#382f28]'
                  : 'dialogue-glass text-[#2c332e]'
              }`}
            >
              <button
                type="button"
                aria-label="Thu gọn bảng ga"
                onClick={() => journeyStore.dismissStationOverlay()}
                className="sticky float-right right-0 top-0 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#efe8da]/90 text-[#4c463e] transition hover:bg-[#e5dcc9] active:scale-95"
              >
                <XIcon size={14} weight="regular" />
              </button>

              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#5e6961] [@media(min-height:540px)]:text-[11px]">
                {isBirthday ? (
                  <SparkleIcon size={12} weight="fill" className="text-[#c99b5b]" />
                ) : (
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: station.accentHex }}
                  />
                )}
                <span>
                  Chặng {station.order} · {station.chapterTitle}
                </span>
              </div>

              <h2
                className={`mt-0.5 leading-tight ${
                  isBirthday
                    ? 'font-handwriting-title text-2xl font-semibold text-[#332922] [@media(min-height:540px)]:text-3xl'
                    : 'font-serif-story text-lg font-semibold text-[#232b26] [@media(min-height:540px)]:text-xl'
                }`}
              >
                {station.stationName}
              </h2>
              <p className="text-[11px] text-[#667169]">{station.subtitle}</p>

              <div className="my-1.5 h-px w-12 bg-[#cbb89b]/80 [@media(min-height:540px)]:my-2.5" />

              <div
                className={`space-y-1.5 text-[12px] leading-[1.55] [@media(min-height:540px)]:text-[14px] [@media(min-height:540px)]:leading-[1.7] ${
                  isBirthday ? 'font-handwriting-body text-[#3e342c]' : 'text-[#313a34]'
                }`}
              >
                {station.closingNarration.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              {station.transitionLine && (
                <p className="font-serif-story mt-2 text-[11.5px] italic text-[#4d6355] [@media(min-height:540px)]:text-[13px]">
                  {station.transitionLine}
                </p>
              )}

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#d8cebd]/70 pt-2 [@media(min-height:540px)]:mt-3.5 [@media(min-height:540px)]:pt-3">
                <span className="text-[10.5px] text-[#6c756d]">
                  Có thể kéo nhẹ hoặc bấm để đi tiếp
                </span>
                <button
                  type="button"
                  onClick={() => journeyStore.departActiveStation()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#4e6b5b] px-4 py-1.5 text-xs font-medium text-[#faf6ef] transition hover:bg-[#3f594b] active:scale-95"
                >
                  {station.leadsToFinalLetter && <EnvelopeOpenIcon size={14} weight="regular" />}
                  <span>{station.nextDestinationLabel}</span>
                  <ArrowRightIcon size={13} weight="bold" />
                </button>
              </div>
            </motion.article>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
