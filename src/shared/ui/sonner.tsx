"use client";

import { Toaster as SonnerToaster } from "sonner";

// dark-only app — no next-themes bridging; the token mapping lives in
// globals.css ([data-sonner-toast] vars), richColors switches error toasts
// onto the --error-* set. bottom-right keeps clear of the dev-only
// simulation panel pinned bottom-left
export function Toaster() {
  return <SonnerToaster theme="dark" position="bottom-right" richColors />;
}
