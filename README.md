# FrameDesk

**Live preview:** https://framedesk-htsnc0ety-adeniyi-adeosuns-projects.vercel.app/

## Architecture

- Next.js (App Router) + React
- graphql-yoga server, persisting to jsonbin.io.
- thin routes: `src/app/` that composes modules;
- domain code lives in `src/modules/<module>` 
- and anything shared by two or more modules lives in `src/shared`.

### State boundaries

Two stores, strictly separated:

- **urql and cache for server state.** No copies of server data in component state, no mirrored caches. When truth is uncertain, the app refetches it rather than guessing.
- **URL state owns navigation**: the active workspace is the route, filters and search live in search params.

Local state is limited to ephemeral UI (form state etc).


### Failure modes

All failure modes are validated by e2e tests, they also generate the videos embedded below

**Scenario A — delayed response from a workspace you've left**

e2e/videos/scenario-a-workspace-switch.webm

**Scenario B — owner demoted to editor mid-session**

e2e/videos/scenario-b-permission-change.webm

**Scenario C — publish confirmation lost in transit**

e2e/videos/scenario-c-uncertain-mutation.webm

**Scenario D — video stuck in processing**

e2e/videos/scenario-d-processing-content.webm

#### Reproducing

Start the seeded dev server and open http://127.0.0.1:3100:

```sh
npm run dev:demo
```

Scenarios A and C are armed from the Simulation panel (bottom-left; Cmd/Ctrl+K toggles it) — the toggles drive `window.__framedeskSim`, a dev-only wrapper around urql's fetch. Requests still reach the server; the fault only delays or withholds the response. The console handle stays available for custom faults (`window.__framedeskSim.addRule(...)`), and `window.__framedeskSim.clearRules()` wipes everything.

**Scenario A — delayed response from a workspace you've left**

1. Open `/workspace/ws-beacon` and wait for its content to load.
2. In the Simulation panel, check **Aperture Studios** under "Delayed content loading" — its content response will arrive 4 seconds late.
3. Switch to Aperture Studios — a loading state shows while its request hangs.
4. Within 4 seconds, switch to Cascade Films. When Aperture's late response finally lands, Cascade's content stays untouched — no stale-workspace leakage. Uncheck Aperture Studios to end the scenario.

**Scenario B — owner demoted to editor mid-session**

1. Open `/workspace/ws-aperture/content/aperture-staged-video` as Owner ("Save and publish" is visible).
2. In the Simulation panel (bottom-left; Cmd/Ctrl+K toggles it), set Workspace role to **Editor**. This writes to the server directly, bypassing the client cache — the open page keeps its stale Owner affordances.
3. Click "Save and publish" anyway. The server rejects it with its reason ("Role editor on workspace ws-aperture lacks content_publish"); the page then refetches and adapts: publish controls gone, editing still allowed.
4. Set the role back to Owner (or use "Reset to original role") so later runs start clean.

**Scenario C — publish confirmation lost in transit**

1. Open `/workspace/ws-aperture/content/aperture-launch-article` (unpublished).
2. In the Simulation panel, check **Lost in transit** under "Publish confirmation" — the server processes the publish, but its response is dropped before reaching the client.
3. Click "Save and publish". The UI reports an uncertain outcome ("We couldn't confirm the result of this action"), then refetches ground truth: the server had processed the publish, so the item shows Published — and it is never blindly retried (`window.__framedeskSim.getLog()` lists exactly one `PublishContentItem` entry).
4. Unpublish to reset the item, then uncheck **Lost in transit**.

**Scenario D — video stuck in processing**

No fault injection needed. Open `/workspace/ws-aperture/content/aperture-processing-video`: the item shows "Processing", publishing is blocked with an explanatory note, and the rest of the page still works. The library card carries the same "Processing" badge.
