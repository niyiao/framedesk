"use client";

import { UrqlProvider } from "@urql/next";
import { useMemo } from "react";
import type { OperationContext, SSRExchange } from "urql";
import { cacheExchange, createClient, fetchExchange, ssrExchange } from "urql";
import { executeExchange } from "@urql/exchange-execute";

import { simFetch } from "./sim-fetch";
import { schema } from "@/server/schema";

const isSsr = typeof window === "undefined";

export const DEFAULT_QUERY_CONTEXT = {
  requestPolicy: "cache-and-network",
} as const satisfies Partial<OperationContext>;

export function GraphqlProvider({ children }: { children: React.ReactNode }) {
  const [client, ssr] = useMemo(() => {
    const ssr: SSRExchange = ssrExchange({ isClient: !isSsr });
    const client = createClient({
      url: "/api/gql",
      preferGetMethod: false,
      // dev-only fault injection for the failure-scenario demos; server-side
      // rendering and production builds use the platform fetch untouched
      fetch:
        isSsr || process.env.NODE_ENV !== "development" ? undefined : simFetch,
      exchanges: [
        cacheExchange,
        ssr,
        isSsr
          ? executeExchange({
              schema,
            })
          : fetchExchange,
      ],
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
