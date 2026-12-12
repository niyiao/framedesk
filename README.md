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

<video src="e2e/videos/scenario-a-workspace-switch.webm" controls></video>

**Scenario B — owner demoted to editor mid-session**

<video src="e2e/videos/scenario-b-permission-change.webm" controls></video>

**Scenario C — publish confirmation lost in transit**

<video src="e2e/videos/scenario-c-uncertain-mutation.webm" controls></video>

**Scenario D — video stuck in processing**

<video src="e2e/videos/scenario-d-processing-content.webm" controls></video>

#### Reproducing

Start the seeded dev server and open http://127.0.0.1:3100:

```sh
npm run dev:demo
```

Scenarios A and C inject faults from the browser console via `window.__framedeskSim` (a dev-only wrapper around urql's fetch). Requests still reach the server — the fault only delays or withholds the response. Clean up with `window.__framedeskSim.clearRules()` when done.

**Scenario A — delayed response from a workspace you've left**

1. Open `/workspace/ws-beacon` and wait for its content to load.
2. In the console, delay Aperture's content response:
   ```js
   window.__framedeskSim.addRule({
     operationName: "WorkspaceContent",
     variables: { workspaceId: "ws-aperture" },
     fault: { kind: "delay-response", delayMs: 4000 },
   })
   ```
3. Switch to Aperture Studios — a loading state shows while its request hangs.
4. Within 4 seconds, switch to Cascade Films. When Aperture's late response finally lands, Cascade's content stays untouched — no stale-workspace leakage.

**Scenario B — owner demoted to editor mid-session**

1. Open `/workspace/ws-aperture/content/aperture-staged-video` as Owner ("Save and publish" is visible).
2. In the Simulation panel (bottom-left; Cmd/Ctrl+K toggles it), set Workspace role to **Editor**. This writes to the server directly, bypassing the client cache — the open page keeps its stale Owner affordances.
3. Click "Save and publish" anyway. The server rejects it with its reason ("Role editor on workspace ws-aperture lacks content_publish"); the page then refetches and adapts: publish controls gone, editing still allowed.
4. Set the role back to Owner (or use "Reset to original role") so later runs start clean.

**Scenario C — publish confirmation lost in transit**

1. Open `/workspace/ws-aperture/content/aperture-launch-article` (unpublished).
2. In the console, drop the publish response:
   ```js
   window.__framedeskSim.addRule({
     operationName: "PublishContentItem",
     variables: { id: "aperture-launch-article" },
     fault: { kind: "timeout", timeoutMs: 300 },
   })
   ```
3. Click "Save and publish". The UI reports an uncertain outcome ("We couldn't confirm the result of this action"), then refetches ground truth: the server had processed the publish, so the item shows Published — and it is never blindly retried (`window.__framedeskSim.getLog()` lists exactly one `PublishContentItem` entry).
4. Unpublish to reset the item for the next run.

**Scenario D — video stuck in processing**

No fault injection needed. Open `/workspace/ws-aperture/content/aperture-processing-video`: the item shows "Processing", publishing is blocked with an explanatory note, and the rest of the page still works. The library card carries the same "Processing" badge.
