"use client";

import type { OperationContext } from "urql";
import { Client, cacheExchange, fetchExchange, Provider } from "urql";

// POST keeps GraphQL operation names/variables in a JSON body so the client
// fetch wrapper (simFetch) can read them for fault injection.
const gqlClient = new Client({
  url: "/api/gql",
  exchanges: [cacheExchange, fetchExchange],
  preferGetMethod: false,
});

// A stable context keeps document-cache queries from resubscribing on re-render.
export const DEFAULT_QUERY_CONTEXT = {
  requestPolicy: "cache-first",
} as const satisfies Partial<OperationContext>;

export function GraphqlProvider({ children }: { children: React.ReactNode }) {
  return <Provider value={gqlClient}>{children}</Provider>;
}
