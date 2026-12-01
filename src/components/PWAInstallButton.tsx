import {Download, Share, X} from 'lucide-react';
import React, {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E5A95C]/40 bg-[#D97736]/20 px-3 py-2 text-xs font-medium text-[#F6D28B] transition-colors hover:bg-[#D97736]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] whitespace-nowrap shrink-0"
        title="Installer l'application sur votre appareil"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Installer</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#BAE6FD]/25 bg-[#10241C] px-3 py-2 text-xs font-medium text-[#E0F2FE] transition-colors hover:bg-[#163025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BAE6FD] whitespace-nowrap shrink-0"
          title="Installer sur iPhone ou iPad"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Installer</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0E2019] p-6 text-[#F2F6F4] shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="ios-install-title"
                  className="font-display text-xl font-semibold text-[#F6D28B]"
                >
                  Installer sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#9CB3A8] hover:bg-white/5 hover:text-white"
                  aria-label="Fermer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#D0DDD6]">
                <li className="flex items-start gap-2.5">
                  <span className="font-semibold text-[#E5A95C] tabular-nums">1.</span>
                  <span>
                    Appuyez sur le bouton{' '}
                    <strong className="inline-flex items-center gap-1 text-white">
                      Partager <Share className="h-3.5 w-3.5" aria-hidden="true" />
                    </strong>{' '}
                    dans la barre Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-semibold text-[#E5A95C] tabular-nums">2.</span>
                  <span>
                    Faites défiler vers le bas puis touchez{' '}
                    <strong className="text-white">Sur l'écran d'accueil</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#D97736] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c5672a]"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
