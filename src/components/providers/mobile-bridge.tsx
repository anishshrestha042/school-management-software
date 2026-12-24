"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, WifiOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function MobileBridge() {
  const router = useRouter();
  const [isOffline, setIsOffline] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    // 1. Register PWA Service Worker
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => {
          // Silently ignore SW registration errors in dev HTTP contexts
        });
    }

    // 2. Online / Offline tracking
    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);

    // 3. PWA Install Prompt (Android Chrome / Edge / Desktop)
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const dismissed = sessionStorage.getItem("shikshahub_install_dismissed");
      setInstallPrompt(e as BeforeInstallPromptEvent);
      if (!dismissed) setShowInstallBanner(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // 4. Native Capacitor Bridge (only activates inside Android / iOS app shell)
    let cleanupCap: (() => void) | undefined;
    const initCapacitor = async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform()) return;

        const [{ StatusBar, Style }, { SplashScreen }, { App: CapApp }, { Network }] =
          await Promise.all([
            import("@capacitor/status-bar"),
            import("@capacitor/splash-screen"),
            import("@capacitor/app"),
            import("@capacitor/network"),
          ]);

        await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
        await StatusBar.setBackgroundColor({ color: "#1E3A5F" }).catch(() => {});
        await SplashScreen.hide().catch(() => {});

        const netStatus = await Network.getStatus().catch(() => ({ connected: true }));
        setIsOffline(!netStatus.connected);

        const netListener = await Network.addListener("networkStatusChange", (s) => {
          setIsOffline(!s.connected);
        });

        // Android hardware back button support
        const backListener = await CapApp.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            CapApp.exitApp();
          }
        });

        // Deep link routing (e.g. https://app.shikshahub.np/exams or shikshahub://attendance)
        const urlListener = await CapApp.addListener("appUrlOpen", (event) => {
          try {
            const parsed = new URL(event.url);
            const path = parsed.pathname || "/dashboard";
            if (path.startsWith("/")) {
              router.push(path + parsed.search);
            }
          } catch {
            // ignore malformed deep links
          }
        });

        cleanupCap = () => {
          netListener.remove();
          backListener.remove();
          urlListener.remove();
        };
      } catch {
        // Running on regular web browser — Capacitor plugins unavailable
      }
    };
    initCapacitor();

    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      cleanupCap?.();
    };
  }, [router]);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setShowInstallBanner(false);
      setInstallPrompt(null);
    }
  };

  return (
    <>
      {isOffline && (
        <div className="fixed top-0 inset-x-0 z-[110] flex items-center justify-center gap-2 bg-rose-600 px-4 py-1.5 text-xs font-medium text-white shadow-md no-print">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline mode — showing cached view. Check your internet connection.</span>
        </div>
      )}

      {showInstallBanner && (
        <div className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:w-80 z-[95] rounded-xl border border-primary/20 bg-card p-3.5 shadow-xl no-print">
          <div className="flex items-start gap-3">
            <img
              src="/icons/icon-192.png"
              alt="ShikshaHub"
              className="h-10 w-10 rounded-lg shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-foreground">Install ShikshaHub App</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Quick access on your home screen with offline fallback.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <Button size="sm" className="h-7 text-[11px]" onClick={handleInstall}>
                  <Download className="h-3 w-3" />
                  Install
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setShowInstallBanner(false);
                    sessionStorage.setItem("shikshahub_install_dismissed", "1");
                  }}
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Not now
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInstallBanner(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
