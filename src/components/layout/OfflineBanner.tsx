"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import gsap from "gsap";

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    // Only run on client
    if (typeof window === "undefined") return;

    // Set initial state
    setIsOffline(!navigator.onLine);

    // Handlers
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // GSAP animation
  useEffect(() => {
    if (isOffline) {
      gsap.fromTo(
        "#offline-banner",
        { y: -50, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.7)", display: "flex" }
      );
    } else {
      gsap.to("#offline-banner", {
        y: -50,
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        display: "none",
      });
    }
  }, [isOffline]);

  return (
    <div
      id="offline-banner"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] hidden items-center gap-2.5 px-4 py-2.5 rounded-2xl shadow-xl border overflow-hidden"
      style={{
        background: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderColor: "rgba(239, 68, 68, 0.3)", // Red border for warning
      }}
    >
      <div
        className="absolute inset-0 z-0 opacity-10"
        style={{
          background: "linear-gradient(90deg, transparent, rgba(239, 68, 68, 0.5), transparent)",
        }}
      />
      <WifiOff className="w-4 h-4 text-red-400 relative z-10" />
      <span
        className="text-[13px] font-medium text-slate-200 relative z-10"
        style={{ fontFamily: "var(--font-sora, sans-serif)" }}
      >
        You are offline. Showing cached data.
      </span>
    </div>
  );
}
