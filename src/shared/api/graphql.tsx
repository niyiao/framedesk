"use client";

import { use, useMemo } from "react";
import { browser } from "react-dom";
import {
  cacheExchange,
  createClient,
  fetchExchange,
  type OperationContext,
  Provider,
} from "urql";

import { simFetch } from "./sim-fetch";

export const DEFAULT_QUERY_CONTEXT = {
  requestPolicy: "cache-and-network",
} as const satisfies Partial<OperationContext>;

export function GraphqlProvider({ children }: { children: React.ReactNode }) {
  // urql runs exclusively in the browser: server rendering suspends here and
  // emits the enclosing Suspense fallback, the tree renders after hydration
  use(browser("urql queries run only in the browser"));

  const client = useMemo(
    () =>
      createClient({
        url: "/api/gql",
        preferGetMethod: false,
        // dev-only fault injection for the failure-scenario demos; production
        // builds use the platform fetch untouched
        fetch: process.env.NODE_ENV === "development" ? simFetch : undefined,
        exchanges: [cacheExchange, fetchExchange],
        suspense: true,
      }),
    [],
  );

  return <Provider value={client}>{children}</Provider>;
}
