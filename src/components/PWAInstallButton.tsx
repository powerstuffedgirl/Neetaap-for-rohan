import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'inline';
}

export function PWAInstallButton({ variant = 'sidebar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'ed-btn-accent flex w-full items-center justify-center gap-2 px-3 py-2.5 text-[11px] whitespace-nowrap'
      : 'ed-btn inline-flex items-center gap-1.5 px-4 py-3 text-xs whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111113]/75 p-4"
        >
          <div className="ed-card relative w-full max-w-md p-7">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install instructions"
              className="ed-btn absolute top-5 right-5 p-1.5 text-[#111113] dark:text-[#F8F7F4]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-[#FF3E00]">
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
                Install PulseNEET
              </span>
            </div>

            <h2
              id="pwa-install-guide-title"
              className="mt-3 font-display text-2xl font-extrabold uppercase tracking-tight text-[#111113] dark:text-[#F8F7F4]"
            >
              {isIOS ? 'Add to iPhone / iPad' : 'Install on Your Device'}
            </h2>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 font-mono text-xs leading-relaxed text-[#45454C] dark:text-zinc-300">
                <li>1. Open PulseNEET directly in Safari (not an embedded preview).</li>
                <li>
                  2. Tap the <strong className="text-[#111113] dark:text-white">Share</strong>{' '}
                  button in the Safari toolbar.
                </li>
                <li>
                  3. Scroll down and tap{' '}
                  <strong className="text-[#111113] dark:text-white">Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 font-mono text-xs leading-relaxed text-[#45454C] dark:text-zinc-300">
                <li>1. Open your live PulseNEET link directly in Chrome, Edge, or Brave.</li>
                <li>
                  2. Tap the browser menu (<strong>⋮</strong>) or the{' '}
                  <strong className="text-[#111113] dark:text-white">Install icon</strong> in the
                  address bar.
                </li>
                <li>
                  3. Choose{' '}
                  <strong className="text-[#111113] dark:text-white">
                    Install app / Add to Home screen
                  </strong>{' '}
                  for full-screen offline access.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="ed-btn-primary mt-6 w-full py-2.5 text-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 left-4 z-50 flex items-center gap-2 border-[1.5px] border-[#FF3E00] bg-[#111113] px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#F8F7F4] lg:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#FF3E00]" aria-hidden="true" />
      <span>Offline Mode · Study data saved locally</span>
    </div>
  );
}
