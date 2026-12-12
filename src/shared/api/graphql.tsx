"use client";

import { UrqlProvider } from "@urql/next";
import { useMemo } from "react";
import type { OperationContext, SSRExchange } from "urql";
import { cacheExchange, createClient, fetchExchange, ssrExchange } from "urql";

import { simFetch } from "./sim-fetch";

const isServer = typeof window === "undefined";

const gqlUrl = isServer
  ? `http://127.0.0.1:${process.env.PORT ?? 3000}/api/gql`
  : "/api/gql";

export const DEFAULT_QUERY_CONTEXT = {
  requestPolicy: "cache-first",
} as const satisfies Partial<OperationContext>;

export function GraphqlProvider({ children }: { children: React.ReactNode }) {
  const [client, ssr] = useMemo(() => {
    const ssr: SSRExchange = ssrExchange({ isClient: !isServer });
    const client = createClient({
      url: gqlUrl,
      preferGetMethod: false,
      // dev-only fault injection for the failure-scenario demos; server-side
      // rendering and production builds use the platform fetch untouched
      fetch:
        isServer || process.env.NODE_ENV !== "development"
          ? undefined
          : simFetch,
      exchanges: [cacheExchange, ssr, fetchExchange],
      suspense: true,
    });
    return [client, ssr] as const;
  }, []);

  return (
    <UrqlProvider client={client} ssr={ssr}>
      {children}
    </UrqlProvider>
  );
}
