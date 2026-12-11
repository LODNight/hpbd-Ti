import { useEffect, useState, type ReactNode } from 'react';
import { DeviceRotateIcon } from '@phosphor-icons/react';
import { journeyStore } from '../engine/journeyStore';

export function PortraitGuard({ children }: { children: ReactNode }) {
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < window.innerHeight : false
  );
  const [allowPortraitFallback, setAllowPortraitFallback] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerWidth < window.innerHeight;
      setIsPortrait(portrait);
      journeyStore.orientation = portrait ? 'portrait' : 'landscape';
      if (!portrait) {
        setAllowPortraitFallback(false);
      }
      journeyStore.notify();
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  const showPrompt = isPortrait && !allowPortraitFallback;

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden">
      {/* Keep children mounted so journeyStore, selectedPhoto & Canvas survive orientation switches */}
      <div
        aria-hidden={showPrompt}
        className={
          showPrompt
            ? 'invisible opacity-0 pointer-events-none w-full h-full'
            : 'w-full h-full'
        }
      >
        {children}
      </div>

      {showPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f4efe6] px-8 text-center text-[#2c332e]"
        >
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e7dfd1] text-[#557566] shadow-sm">
            <DeviceRotateIcon size={34} weight="regular" className="animate-pulse" />
          </div>
          <h1 className="font-serif-story text-xl font-medium tracking-tight text-[#2c332e]">
            Xoay ngang điện thoại nhé
          </h1>
          <p className="mt-2.5 max-w-[28ch] text-sm leading-relaxed text-[#5a635c]">
            Chuyến tàu kí ức được thiết kế cho màn hình ngang để bạn ngắm trọn vẹn từng khung cảnh.
          </p>
          <button
            type="button"
            onClick={() => setAllowPortraitFallback(true)}
            className="mt-5 rounded-full border border-[#d1c7b6] bg-[#faf6ef] px-4 py-1.5 text-xs font-medium text-[#5a635c] transition hover:bg-[#efe8da] active:scale-95"
          >
            Xem tiếp ở màn hình dọc
          </button>
        </div>
      )}
    </div>
  );
}
