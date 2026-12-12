"use client";

import { GraphqlProvider } from "@/shared/api/graphql";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <GraphqlProvider>{children}</GraphqlProvider>;
}
