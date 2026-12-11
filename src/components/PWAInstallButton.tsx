import React, { useState } from "react";
import { Download, Share, PlusSquare, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  colorMode: "dark" | "light";
  interactiveBtnClass: string;
  variant?: "header" | "card";
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  colorMode,
  interactiveBtnClass,
  variant = "header",
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress install prompt when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  // In header: render when natively installable or on iOS Safari
  if (variant === "header" && !isInstallable && !isIOS) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === "header" ? (
        <button
          type="button"
          onClick={handleAction}
          title={isIOS ? "Add Maya AI to your iPhone or iPad Home Screen" : "Install Maya AI as a mobile app"}
          aria-label="Install Maya AI app"
          className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3.5 px-2.5 rounded-xl bg-gradient-to-r ${interactiveBtnClass} text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{isIOS ? "Add App" : "Install App"}</span>
        </button>
      ) : (
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            colorMode === "dark"
              ? "bg-zinc-900/60 border-zinc-800 text-zinc-100"
              : "bg-zinc-50 border-zinc-200 text-zinc-900"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                colorMode === "dark"
                  ? "bg-zinc-800 text-pink-400"
                  : "bg-white border border-zinc-200 text-pink-600"
              }`}
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">Install Maya AI on Your Phone</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                Launch full-screen from your Home Screen like a native mobile app with zero browser bars.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAction}
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r ${interactiveBtnClass} text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.98] cursor-pointer`}
          >
            <Download className="w-4 h-4" />
            <span>
              {isInstallable
                ? "Install App Now"
                : isIOS
                ? "How to Install on iPhone / iPad"
                : "How to Add to Home Screen"}
            </span>
          </button>
        </div>
      )}

      {/* Guided Mobile Install Sheet (iOS Safari / Manual Browser Flow) */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 shadow-2xl safe-bottom ${
              colorMode === "dark"
                ? "bg-zinc-950 border-zinc-800 text-zinc-100"
                : "bg-white border-zinc-200 text-zinc-900"
            }`}
          >
            {/* Mobile Sheet Handle */}
            <div className="w-10 h-1.5 rounded-full bg-zinc-400/40 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold">
                {isIOS ? "Install on iPhone / iPad" : "Install Maya AI App"}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-xs font-semibold">
                    1
                  </span>
                  <span className="pt-0.5 leading-relaxed">
                    Tap the <strong className="inline-flex items-center gap-1 text-zinc-900 dark:text-white"><Share className="w-3.5 h-3.5" /> Share</strong> button in the Safari toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-xs font-semibold">
                    2
                  </span>
                  <span className="pt-0.5 leading-relaxed">
                    Scroll down and tap <strong className="inline-flex items-center gap-1 text-zinc-900 dark:text-white"><PlusSquare className="w-3.5 h-3.5" /> Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-xs font-semibold">
                    3
                  </span>
                  <span className="pt-0.5 leading-relaxed">
                    Tap <strong className="text-zinc-900 dark:text-white">Add</strong> to launch Maya AI full-screen from your Home Screen.
                  </span>
                </li>
              </ol>
            ) : (
              <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Open your mobile browser menu (<strong>⋮</strong> in Chrome/Edge) and tap{" "}
                <strong className="text-zinc-900 dark:text-white">Install app</strong> or{" "}
                <strong className="text-zinc-900 dark:text-white">Add to Home screen</strong> to launch Maya AI in full-screen app mode.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className={`mt-5 w-full min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                colorMode === "dark"
                  ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
                  : "bg-zinc-100 hover:bg-zinc-200 text-zinc-900"
              }`}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
