import { useEffect, useState, type ReactNode } from 'react';
import { DeviceRotateIcon } from '@phosphor-icons/react';

export function PortraitGuard({ children }: { children: ReactNode }) {
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < window.innerHeight : false
  );

  useEffect(() => {
    const check = () => {
      setIsPortrait(window.innerWidth < window.innerHeight);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden">
      {/* Keep children mounted so journeyStore & Canvas state survive orientation switches */}
      <div className={isPortrait ? 'invisible pointer-events-none w-full h-full' : 'w-full h-full'}>
        {children}
      </div>

      {isPortrait && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f4efe6] px-8 text-center text-[#2c332e]"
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
        </div>
      )}
    </div>
  );
}
