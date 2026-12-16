"use client";

import { useEffect } from "react";

// Registers the offline app-shell service worker in production builds only.
// Development keeps normal Next.js hot reload without a stale precache.
export default function PwaRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // PWA is progressive enhancement; the app still works without it.
      });
  }, []);

  return null;
}
