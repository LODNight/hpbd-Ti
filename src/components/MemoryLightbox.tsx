import { useEffect, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon, XIcon } from '@phosphor-icons/react';
import { JOURNEY_STAGES, MEMORY_PHOTOS, type MemoryPhoto } from '../data/journey';
import { createMemoryPlaceholderSvg } from '../data/placeholderArt';
import { journeyStore } from '../engine/journeyStore';

export function MemoryLightbox({
  photo,
  onClose,
  onNavigate,
  hasPrev = false,
  hasNext = false,
}: {
  photo: MemoryPhoto | null;
  onClose: () => void;
  onNavigate?: (dir: -1 | 1) => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photo?.id]);

  useEffect(() => {
    if (!photo) return;
    journeyStore.isLocked = true;
    journeyStore.isPhotoOpen = true;
    journeyStore.isPaused = true;
    journeyStore.notify();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev && onNavigate) {
        e.preventDefault();
        onNavigate(-1);
      } else if (e.key === 'ArrowRight' && hasNext && onNavigate) {
        e.preventDefault();
        onNavigate(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      journeyStore.isLocked = journeyStore.birthdayCardOpen || journeyStore.endingTriggered;
      journeyStore.isPhotoOpen = false;
      journeyStore.isPaused = journeyStore.birthdayCardOpen || journeyStore.endingTriggered;
      journeyStore.notify();
    };
  }, [photo, onClose, onNavigate, hasPrev, hasNext]);

  if (!photo) return null;

  const idx = MEMORY_PHOTOS.findIndex((m) => m.id === photo.id);
  const accentHex =
    JOURNEY_STAGES.find((s) => s.id === photo.stageId)?.accentHex ?? '#73956f';
  const fallbackSrc = createMemoryPlaceholderSvg(
    idx >= 0 ? idx + 1 : 1,
    photo.title,
    accentHex
  );
  const isVideo = photo.mediaType === 'video' && !imgFailed;
  const displaySrc = imgFailed ? fallbackSrc : photo.src;

  return (
    <div
      data-testid="lightbox-backdrop"
      data-no-drag="true"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#18201c]/55 p-4 backdrop-blur-sm md:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="paper-card relative grid max-h-[86dvh] w-full max-w-2xl grid-cols-12 items-center gap-4 overflow-hidden rounded-md border border-[#d8cebd] p-3.5 sm:p-5"
      >
        <button
          type="button"
          aria-label="Đóng ảnh"
          onClick={onClose}
          className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#efe8da] text-[#2c332e] transition hover:bg-[#e5dcc9] active:scale-95"
        >
          <XIcon size={16} weight="regular" />
        </button>

        {/* Left: Large Photo or Video with graceful SVG fallback */}
        <div className="col-span-7 overflow-hidden rounded-sm bg-[#ebe4d6]">
          {isVideo ? (
            <video
              src={photo.src}
              controls
              autoPlay
              loop
              playsInline
              onError={() => setImgFailed(true)}
              className="max-h-[68dvh] w-full bg-black/10 object-contain"
            />
          ) : (
            <img
              src={displaySrc}
              alt={photo.title}
              onError={() => setImgFailed(true)}
              className="max-h-[68dvh] w-full object-cover"
            />
          )}
        </div>

        {/* Right: Newspaper-style Date, Title, Caption & Prev/Next controls */}
        <div className="col-span-5 flex flex-col justify-center pr-2">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#5c7565]">
            {photo.date}
          </span>
          <h2 className="font-serif-story mt-1.5 text-lg font-medium leading-snug text-[#2c332e] md:text-xl">
            {photo.title}
          </h2>
          <div className="my-2.5 h-px w-10 bg-[#c9bea9]" />
          <p className="text-xs leading-relaxed text-[#4f5952] md:text-sm">
            {photo.caption}
          </p>

          {onNavigate && (hasPrev || hasNext) && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                aria-label="Ảnh trước"
                disabled={!hasPrev}
                onClick={() => onNavigate(-1)}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d5cab6] bg-[#f4ede0] text-[#2c332e] transition hover:bg-[#e8decb] disabled:opacity-35"
              >
                <CaretLeftIcon size={14} weight="bold" />
              </button>
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                disabled={!hasNext}
                onClick={() => onNavigate(1)}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d5cab6] bg-[#f4ede0] text-[#2c332e] transition hover:bg-[#e8decb] disabled:opacity-35"
              >
                <CaretRightIcon size={14} weight="bold" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
