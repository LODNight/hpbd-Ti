import { useEffect } from 'react';
import { XIcon } from '@phosphor-icons/react';
import type { MemoryPhoto } from '../data/journey';
import { journeyStore } from '../engine/journeyStore';

export function MemoryLightbox({
  photo,
  onClose,
}: {
  photo: MemoryPhoto | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!photo) return;
    journeyStore.isLocked = true;
    journeyStore.notify();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      journeyStore.isLocked = false;
      journeyStore.notify();
    };
  }, [photo, onClose]);

  if (!photo) return null;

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

        {/* Left: Large Photo */}
        <div className="col-span-7 overflow-hidden rounded-sm bg-[#ebe4d6]">
          <img
            src={photo.src}
            alt={photo.title}
            className="max-h-[68dvh] w-full object-cover"
          />
        </div>

        {/* Right: Newspaper-style Date, Title & Caption */}
        <div className="col-span-5 flex flex-col justify-center pr-2">
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#5c7565]">
            {photo.date}
          </span>
          <h2 className="font-serif-story mt-1.5 text-lg font-medium leading-snug text-[#2c332e] md:text-xl">
            {photo.title}
          </h2>
          <div className="my-2.5 h-px w-10 bg-[#c9bea9]" />
          <p className="text-xs leading-relaxed text-[#4f5952] md:text-sm">
            {photo.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
