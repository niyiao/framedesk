"use client";

import { Suspense } from "react";
import { GraphqlProvider } from "@/shared/api/graphql";
import { Toaster } from "@/shared/ui/sonner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  // GraphqlProvider renders browser-only, so during server rendering this
  // boundary suspends and reveals the subtree after hydration
  return (
    <Suspense fallback={null}>
      <GraphqlProvider>
        {children}
        <Toaster />
      </GraphqlProvider>
    </Suspense>
  );
}
