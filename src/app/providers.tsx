"use client";

import { GraphqlProvider } from "@/shared/api/graphql";
import { Toaster } from "@/shared/ui/sonner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <GraphqlProvider>
      {children}
      <Toaster />
    </GraphqlProvider>
  );
}
