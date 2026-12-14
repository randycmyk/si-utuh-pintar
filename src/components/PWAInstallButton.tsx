import React, { useState } from 'react';
import { Download, Maximize, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AudioMgr } from '../utils/audio';
import { enterAppFullscreen, isFullscreenSupported } from '../utils/fullscreen';

interface PWAInstallButtonProps {
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Suppress button when already running as an installed fullscreen/standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    AudioMgr.playSFX('click');
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const handleEnterFullscreenNow = async () => {
    AudioMgr.playSFX('click');
    await enterAppFullscreen();
    setShowGuideModal(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cyan-400/55 bg-cyan-500/18 px-3 py-1.5 text-[11.5px] font-extrabold text-cyan-100 shadow-sm transition-all hover:border-cyan-300 hover:bg-cyan-500/28 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-xs ${className}`}
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
        ) : (
          <Smartphone className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
        )}
        <span>Install App (Full Screen)</span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-cyan-400/45 bg-slate-900 p-5 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
                  {isIOS ? <Share className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
                </div>
                <div>
                  <h3
                    id="pwa-install-guide-title"
                    className="font-[var(--font-display)] text-base font-bold text-white"
                  >
                    Install SI UTUH PINTAR
                  </h3>
                  <p className="text-[11px] font-semibold text-cyan-300">
                    Full Screen Native App Mode
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install guide"
                className="cursor-pointer rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-700/80 bg-slate-950/75 p-3.5 text-xs leading-relaxed text-slate-200">
                <p className="font-bold text-white">Safari iPhone / iPad:</p>
                <ol className="list-decimal space-y-1.5 pl-4">
                  <li>
                    Ketuk tombol <strong className="text-cyan-300">Bagikan (Share)</strong> di bilah
                    bawah Safari.
                  </li>
                  <li>
                    Gulir ke bawah lalu pilih{' '}
                    <strong className="text-emerald-300">
                      Tambah ke Layar Utama (Add to Home Screen)
                    </strong>
                    .
                  </li>
                  <li>
                    Buka ikon <strong className="text-amber-300">SI UTUH</strong> dari layar utama
                    untuk bermain layar penuh tanpa bilah browser!
                  </li>
                </ol>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-700/80 bg-slate-950/75 p-3.5 text-xs leading-relaxed text-slate-200">
                <p className="font-bold text-white">Android Chrome / Desktop Browser:</p>
                <ol className="list-decimal space-y-1.5 pl-4">
                  <li>
                    Buka menu browser (<strong className="text-cyan-300">⋮</strong> atau ikon{' '}
                    <strong className="text-cyan-300">Install</strong> di bilah alamat).
                  </li>
                  <li>
                    Pilih{' '}
                    <strong className="text-emerald-300">
                      Install App / Tambahkan ke Layar Utama
                    </strong>
                    .
                  </li>
                  <li>
                    Jalankan <strong className="text-amber-300">SI UTUH PINTAR</strong> dari layar
                    utama agar bilah URL tersembunyi otomatis.
                  </li>
                </ol>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              {isFullscreenSupported() && (
                <button
                  type="button"
                  onClick={handleEnterFullscreenNow}
                  className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-cyan-400 to-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition-transform hover:brightness-105 active:translate-y-0.5"
                >
                  <Maximize className="h-4 w-4" />
                  <span>Enter Full Screen Now</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
