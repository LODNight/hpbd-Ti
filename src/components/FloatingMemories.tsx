import { useEffect, useMemo, useRef, useState } from 'react';
import { FilmStripIcon } from '@phosphor-icons/react';
import { JOURNEY_STAGES, MEMORY_PHOTOS, type MemoryPhoto } from '../data/journey';
import { createMemoryPlaceholderSvg } from '../data/placeholderArt';
import {
  computeMemoryTransform,
  computeStationPhotoMask,
  journeyStore,
} from '../engine/journeyStore';

const CARD_SIZES: Record<MemoryPhoto['aspect'], string> = {
  portrait: 'w-[clamp(106px,31dvh,220px)]',
  landscape: 'w-[clamp(156px,45dvh,300px)]',
  square: 'w-[clamp(122px,35dvh,240px)]',
};

const IMG_ASPECT: Record<MemoryPhoto['aspect'], string> = {
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
  square: 'aspect-square',
};

const WINDOW_MOUNT_RADIUS = 0.055;

function getAccentForStage(stageId: MemoryPhoto['stageId']): string {
  return JOURNEY_STAGES.find((s) => s.id === stageId)?.accentHex ?? '#73956f';
}

export function FloatingMemories({
  onSelectPhoto,
}: {
  onSelectPhoto: (photo: MemoryPhoto) => void;
}) {
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const downPosRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const [bucket, setBucket] = useState<number>(() => Math.round(journeyStore.progress * 100));
  const lastBucketRef = useRef<number>(Math.round(journeyStore.progress * 100));
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const visibleWindowPhotos = useMemo(() => {
    const center = bucket / 100;
    return MEMORY_PHOTOS.filter((p) => Math.abs(p.appearAt - center) <= WINDOW_MOUNT_RADIUS);
  }, [bucket]);

  useEffect(() => {
    let rafId = 0;
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateCards = (nowMs: number) => {
      const p = journeyStore.progress;
      const nextBucket = Math.round(p * 100);
      if (nextBucket !== lastBucketRef.current) {
        lastBucketRef.current = nextBucket;
        setBucket(nextBucket);
      }

      const vw = window.innerWidth || 844;
      const vh = window.innerHeight || 390;
      const stationMask = computeStationPhotoMask(p);
      const idleSec = journeyStore.isPaused || reduceMotion ? 0 : nowMs * 0.001;

      for (let i = 0; i < visibleWindowPhotos.length; i++) {
        const photo = visibleWindowPhotos[i];
        const el = cardRefs.current.get(photo.id);
        if (!el) continue;
        const t = computeMemoryTransform(photo, p, vw, vh);
        if (!t.visible || stationMask <= 0.01) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.visibility = 'hidden';
        } else {
          const idleBob =
            (idleSec === 0 ? 0 : Math.sin(idleSec * 1.35 + i * 0.9) * 3.2) * stationMask;
          const idleTilt =
            (idleSec === 0 ? 0 : Math.cos(idleSec * 0.9 + i * 1.1) * 0.8) * stationMask;
          el.style.visibility = 'visible';
          el.style.opacity = t.opacity.toFixed(3);
          el.style.pointerEvents = t.opacity > 0.25 && stationMask > 0.25 ? 'auto' : 'none';
          el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${(t.y + idleBob).toFixed(1)}px, 0) translate(-50%, 0) rotate(${(t.rotateDeg + idleTilt).toFixed(2)}deg) scale(${t.scale.toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(updateCards);
    };

    rafId = requestAnimationFrame(updateCards);
    return () => cancelAnimationFrame(rafId);
  }, [visibleWindowPhotos]);

  return (
    <div
      aria-label="Kí ức dọc chuyến tàu"
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-[74%] overflow-visible"
    >
      {visibleWindowPhotos.map((photo) => {
        const isFocused = focusedId === photo.id;
        const globalIdx = MEMORY_PHOTOS.findIndex((m) => m.id === photo.id);
        const fallbackSrc = createMemoryPlaceholderSvg(
          globalIdx >= 0 ? globalIdx + 1 : 1,
          photo.title,
          getAccentForStage(photo.stageId)
        );
        const isVideo = photo.mediaType === 'video' && !failedIds[photo.id];
        const resolvedSrc = failedIds[photo.id] ? fallbackSrc : photo.src;

        return (
          <button
            key={photo.id}
            ref={(el) => {
              if (el) {
                cardRefs.current.set(photo.id, el);
              } else {
                cardRefs.current.delete(photo.id);
              }
            }}
            type="button"
            data-no-drag="true"
            onPointerDown={(e) => {
              downPosRef.current = { id: photo.id, x: e.clientX, y: e.clientY };
              setFocusedId(photo.id);
            }}
            onPointerEnter={() => setFocusedId(photo.id)}
            onPointerLeave={() =>
              setFocusedId((prev) => (prev === photo.id ? null : prev))
            }
            onPointerCancel={() =>
              setFocusedId((prev) => (prev === photo.id ? null : prev))
            }
            onFocus={() => setFocusedId(photo.id)}
            onBlur={() => setFocusedId((prev) => (prev === photo.id ? null : prev))}
            onClick={(e) => {
              // Guard against accidental open during horizontal drag across the card (T04)
              if (e.detail !== 0 && downPosRef.current?.id === photo.id) {
                const dist = Math.hypot(
                  e.clientX - downPosRef.current.x,
                  e.clientY - downPosRef.current.y
                );
                if (dist > 8) return;
              }
              setFocusedId(null);
              onSelectPhoto(photo);
            }}
            style={{ opacity: 0, visibility: 'hidden', willChange: 'transform, opacity' }}
            className={`paper-card absolute left-0 top-0 ${CARD_SIZES[photo.aspect]} rounded-sm border p-1.5 pb-2.5 text-left transition-[box-shadow,border-color] duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#557566] ${
              isFocused
                ? 'z-20 border-[#5b7f67] shadow-2xl ring-2 ring-[#5b7f67]/30'
                : 'border-[#d9cfbe] hover:z-20 hover:border-[#5b7f67] hover:shadow-xl'
            }`}
          >
            <div className="mb-1 flex items-center justify-between gap-1 border-b border-[#e2d9c9] pb-0.5 text-[9px] uppercase tracking-[0.1em] text-[#6d746d]">
              <span className="truncate">{photo.date}</span>
              {photo.mediaType === 'video' && (
                <FilmStripIcon size={11} weight="fill" className="shrink-0 text-[#5b7f67]" />
              )}
            </div>
            <div
              className={`w-full overflow-hidden rounded-[2px] bg-[#ebe4d6] ${IMG_ASPECT[photo.aspect]}`}
            >
              {isVideo ? (
                <video
                  src={photo.src}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  onError={() => {
                    setFailedIds((prev) => (prev[photo.id] ? prev : { ...prev, [photo.id]: true }));
                  }}
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={resolvedSrc}
                  alt={photo.title}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onError={() => {
                    setFailedIds((prev) => (prev[photo.id] ? prev : { ...prev, [photo.id]: true }));
                  }}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <p className="font-serif-story mt-1.5 truncate text-[11px] font-medium text-[#2c332e] md:text-xs">
              {photo.title}
            </p>
          </button>
        );
      })}
    </div>
  );
}
