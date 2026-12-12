<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Rules

- Domain code lives in `src/modules/<module>`; each module owns only what it needs: `assets`, `components`, `hooks`, `lib`, `testing`, `types`, `api`, `store`.
- `src/shared` holds resources shared by two or more modules (UI primitives, stores, testing utils).
- Route files in `src/app/` stay thin; they compose modules.
- State boundaries are strict:
  - **urql** = sole source of truth for server state
  - **URL** (route + search params) = navigation, active workspace, filters, search
  - **zustand** = client-only state (theme, simulation controls, transient UI)
- No simulation or fault-injection flags in server resolvers; simulation lives in the client fetch wrapper + `simStore`.
- Prefer extension over variants: build `<AuthButton />` from shared `<Button />`, never `<Button type="auth">`.
- Pass stable `context` references (e.g. `DEFAULT_QUERY_CONTEXT`) to urql `useQuery` hooks — inline objects resubscribe document-cache queries every render.
- Keep `preferGetMethod: false` on the client urql instance so `simFetch` can read JSON GraphQL operation names/variables (Scenarios A & C).
- Tests use `[file].test.ts(x)` next to the file under test. Unit/integration via Vitest, end-to-end via Playwright.

## Hotpaths

- `src/proxy.ts` — Next 16 proxy minting `framedesk-session` on first load and forwarding it, so RSC, `/api/gql`, and GraphiQL share one session.
- `src/app/api/gql/route.ts` — `graphql-yoga` route handler + GraphiQL.
- `src/app/workspaces/[workspaceId]/page.tsx` — thin RSC route preloading workspaces via `getServerUrqlClient` (`yoga.fetch`).
- `src/server/` — `seed.ts` (`@ngneat/falso`), `thumbnails.ts` (SVG data URIs), `db.ts` (session-scoped Map + optional JSON persistence), `schema.ts`, `yoga.ts`.
- `src/shared/graphql/` — `types.ts`, `documents.ts` (`TypedDocumentNode`), `simFetch.ts`, `exchanges.ts` (`permissionDriftExchange`), `urqlClient.ts`, `UrqlAppProvider.tsx`, `urqlServer.ts`, `errors.ts`.
- `src/shared/store/simStore.ts` — client-only Zustand store (theme, simulation toggles, spoofed roles, uncertain publishes).
- `src/shared/components/ui/` — shadcn/Radix UI primitives.
- `src/modules/` — `workspaces`, `content`, `simulation`.
- `src/shared/testing/` — Vitest setup + `createTestUrqlClient.ts` (`yoga.fetch` harness).
- `e2e/` — Playwright specs (`core-features.spec.ts`, `failure-scenarios.spec.ts`, `video: "on"`).
- Commands: `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`.
