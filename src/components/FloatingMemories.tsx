import { useEffect, useRef } from 'react';
import { MEMORY_PHOTOS, type MemoryPhoto } from '../data/journey';
import { computeMemoryTransform, journeyStore } from '../engine/journeyStore';

const CARD_SIZES: Record<MemoryPhoto['aspect'], string> = {
  portrait: 'w-[104px] sm:w-[132px] md:w-[168px]',
  landscape: 'w-[144px] sm:w-[178px] md:w-[224px]',
  square: 'w-[116px] sm:w-[146px] md:w-[184px]',
};

const IMG_ASPECT: Record<MemoryPhoto['aspect'], string> = {
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
  square: 'aspect-square',
};

export function FloatingMemories({
  onSelectPhoto,
}: {
  onSelectPhoto: (photo: MemoryPhoto) => void;
}) {
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    let rafId = 0;

    const updateCards = () => {
      const p = journeyStore.progress;
      const vw = window.innerWidth || 844;
      const vh = window.innerHeight || 390;

      for (let i = 0; i < MEMORY_PHOTOS.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const photo = MEMORY_PHOTOS[i];
        const t = computeMemoryTransform(photo, p, vw, vh);
        if (!t.visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.visibility = 'hidden';
        } else {
          el.style.visibility = 'visible';
          el.style.opacity = t.opacity.toFixed(3);
          el.style.pointerEvents = t.opacity > 0.25 ? 'auto' : 'none';
          el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) translate(-50%, 0) rotate(${t.rotateDeg.toFixed(2)}deg) scale(${t.scale.toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(updateCards);
    };

    rafId = requestAnimationFrame(updateCards);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-label="Kí ức dọc chuyến tàu"
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-[52%] overflow-visible"
    >
      {MEMORY_PHOTOS.map((photo, index) => (
        <button
          key={photo.id}
          ref={(el) => {
            cardRefs.current[index] = el;
          }}
          type="button"
          data-no-drag="true"
          onClick={() => onSelectPhoto(photo)}
          style={{ opacity: 0, visibility: 'hidden', willChange: 'transform, opacity' }}
          className={`paper-card absolute left-0 top-0 ${CARD_SIZES[photo.aspect]} rounded-sm border border-[#d9cfbe] p-1.5 pb-2.5 text-left transition-shadow hover:shadow-xl active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#557566]`}
        >
          <div className="mb-1 flex items-center justify-between border-b border-[#e2d9c9] pb-0.5 text-[9px] uppercase tracking-[0.12em] text-[#6d746d]">
            <span className="truncate">{photo.date}</span>
          </div>
          <div className={`w-full overflow-hidden rounded-[2px] bg-[#ebe4d6] ${IMG_ASPECT[photo.aspect]}`}>
            <img
              src={photo.src}
              alt={photo.title}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>
          <p className="font-serif-story mt-1.5 truncate text-[11px] font-medium text-[#2c332e] md:text-xs">
            {photo.title}
          </p>
        </button>
      ))}
    </div>
  );
}
