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
- Prefer extension over variants: build `<AuthButton />` from shared `<Button />`, never `<Button type="auth">`.
- Pass stable `context` references (e.g. `DEFAULT_QUERY_CONTEXT`) to urql `useQuery` hooks — inline objects resubscribe document-cache queries every render.
- Keep `preferGetMethod: false` on the client urql instance so `simFetch` can read JSON GraphQL operation names/variables (Scenarios A & C).
- Tests use `[file].test.ts(x)` next to the file under test. Unit/integration via Vitest, end-to-end via Playwright.

## Hotpaths

- `src/app/api/gql/route.ts` — `graphql-yoga` route handler + GraphiQL.
- `src/app/page.tsx` — `force-dynamic` redirect to the first seeded workspace.
- `src/app/workspace/[wid]/page.tsx` — thin RSC route composing the `content-library` module.
- `src/app/globals.css` — "Circo Minimal Dark" design tokens: `:root` vars + `@theme` mappings (palette, fonts, type scale, spacing, radii, motion).
- `src/app/providers.tsx` — client providers boundary mounting the urql `GraphqlProvider`.
- `src/server/` — `schema.ts` (+ `ContentType`/`failed` enums), `resolvers.ts`, `db.ts` (jsonbin-only source of truth: every request reads the bin, empty/malformed bins are seeded on first read, strict record validation), `jsonbin.ts` (transport; `FRAMEDESK_TEST_SEED=1` swaps in an in-process stand-in), `seed.ts` (`@ngneat/falso`; `deterministicSeedDb` fills the stand-in), `types.ts`, `yoga.ts`.
- `src/shared/api/graphql.tsx` — urql client (`preferGetMethod: false`) + `GraphqlProvider` + `DEFAULT_QUERY_CONTEXT`.
- `src/shared/lib/utils.ts` — `cn` from `cn/config`, extended with the design system's custom `--text-*` font-size scale (so `text-label-sm` merges as a size, not a color).
- `src/shared/ui/` — shadcn/Radix primitives: `button`, `badge`, `input`, `select`, `dropdown-menu`, `skeleton`.
- `src/modules/content-library/` — the content listing page: `api/operations.ts` (typed urql documents), `lib/filters.ts` (filter parse/serialize + matching + time-ago), `hooks/use-content-filters.ts` (search-param-synced filters), `components/` (header, workspace switcher, filter bar, responsive card/list item, status badges, empty state).
- `src/shared/testing/` — Vitest setup.
- `src/shared/api/sim-fetch.ts` — dev-only urql fetch wrapper (`window.__framedeskSim`) that delays or withholds GraphQL responses by operation name/variables; powers the failure-scenario e2e mocks and manual review demos.
- `e2e/` — Playwright failure-scenario specs (A–D) + `sim.ts` helpers; `e2e/README.md` documents the scenarios and manual demo flows.
- Commands: `npm run dev`, `npm run dev:demo` (FRAMEDESK_TEST_SEED=1: deterministic jsonbin stand-in on port 3100, isolated `.next-e2e` build dir), `npm run build`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run db:reset`.
