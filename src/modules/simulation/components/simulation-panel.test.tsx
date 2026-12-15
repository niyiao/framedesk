import { cleanup, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cacheExchange, createClient, fetchExchange, Provider } from "urql";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { WorkspaceSummary } from "@/shared/api/operations";
import type { SimRule } from "@/shared/api/sim-fetch";

import { SimulationPanel } from "./simulation-panel";

function gqlResponse(payload: unknown) {
  const body = JSON.stringify(payload);
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    headers: {
      get: (name: string) =>
        name.toLowerCase() === "content-type" ? "application/json" : null,
    },
    text: async () => body,
    json: async () => JSON.parse(body),
  };
}

const WORKSPACES: WorkspaceSummary[] = [
  {
    id: "ws-1",
    name: "Alpha Studio",
    role: "owner",
    permissions: [],
    itemCount: 3,
  },
  {
    id: "ws-2",
    name: "Beta Media",
    role: "editor",
    permissions: [],
    itemCount: 2,
  },
];

function stubWorkspacesQuery(workspaces: WorkspaceSummary[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        query?: string;
      };
      if (!body.query?.includes("query Workspaces")) {
        throw new Error(
          `Unhandled GraphQL operation: ${body.query?.slice(0, 80)}`,
        );
      }
      return gqlResponse({ data: { workspaces } });
    }),
  );
}

// an empty workspaces list keeps tweakpane out of the exercise: without a
// role to bind (and without a sim handle stubbed below), the pane effect
// never runs and only the visibility toggle is under test
function stubEmptyWorkspaces() {
  stubWorkspacesQuery([]);
}

function stubSimHandle(rules: SimRule[] = []) {
  const handle = {
    addRule: vi.fn(),
    removeRule: vi.fn(),
    clearRules: vi.fn(),
    getRules: () => rules,
    getLog: () => [],
  };
  window.__framedeskSim = handle;
  return handle;
}

function renderPanel() {
  const client = createClient({
    url: "/api/gql",
    exchanges: [cacheExchange, fetchExchange],
    preferGetMethod: false,
  });
  return render(
    <Provider value={client}>
      <SimulationPanel workspaceId="ws-1" />
    </Provider>,
  );
}

const panelRoot = (container: HTMLElement) =>
  container.querySelector("div.fixed") as HTMLDivElement;

// tweakpane renders one checkbox per workspace delay plus the publish
// toggle, in pane order
const panelCheckboxes = (container: HTMLElement) =>
  Array.from(
    panelRoot(container).querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    ),
  );

afterEach(() => {
  cleanup();
  delete window.__framedeskSim;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("SimulationPanel", () => {
  it("is visible by default and toggles with cmd+k and ctrl+k", async () => {
    stubEmptyWorkspaces();
    const { container } = renderPanel();

    const root = panelRoot(container);
    expect(root).not.toHaveClass("hidden");

    await userEvent.keyboard("{Meta>}k{/Meta}");
    expect(root).toHaveClass("hidden");

    await userEvent.keyboard("{Meta>}k{/Meta}");
    expect(root).not.toHaveClass("hidden");

    await userEvent.keyboard("{Control>}k{/Control}");
    expect(root).toHaveClass("hidden");
  });

  it("is hidden by default in production and toggles on", async () => {
    vi.stubEnv("NODE_ENV", "production");
    stubEmptyWorkspaces();
    const { container } = renderPanel();

    const root = panelRoot(container);
    expect(root).toHaveClass("hidden");

    await userEvent.keyboard("{Meta>}k{/Meta}");
    expect(root).not.toHaveClass("hidden");
  });

  it("drives scenario A and C rules through the sim tool's toggles", async () => {
    stubWorkspacesQuery(WORKSPACES);
    const sim = stubSimHandle();
    const { container } = renderPanel();

    const boxes = await waitFor(() => {
      const found = panelCheckboxes(container);
      expect(found).toHaveLength(3);
      return found;
    });
    expect(boxes.every((box) => !box.checked)).toBe(true);

    await userEvent.click(boxes[0]);
    expect(sim.addRule).toHaveBeenCalledWith({
      operationName: "WorkspaceContent",
      variables: { workspaceId: "ws-1" },
      fault: { kind: "delay-response", delayMs: 4000 },
    });

    await userEvent.click(boxes[2]);
    expect(sim.addRule).toHaveBeenCalledWith({
      operationName: "PublishContentItem",
      fault: { kind: "timeout", timeoutMs: 300 },
    });
    expect(sim.addRule).toHaveBeenCalledTimes(2);

    await userEvent.click(boxes[0]);
    expect(sim.removeRule).toHaveBeenCalledWith({
      operationName: "WorkspaceContent",
      variables: { workspaceId: "ws-1" },
    });

    await userEvent.click(boxes[2]);
    expect(sim.removeRule).toHaveBeenCalledWith({
      operationName: "PublishContentItem",
    });
    expect(sim.removeRule).toHaveBeenCalledTimes(2);
  });

  it("rebuilds toggle state from rules that already exist in the sim tool", async () => {
    stubWorkspacesQuery(WORKSPACES);
    stubSimHandle([
      {
        operationName: "WorkspaceContent",
        variables: { workspaceId: "ws-2" },
        fault: { kind: "delay-response", delayMs: 4000 },
      },
      {
        operationName: "PublishContentItem",
        fault: { kind: "timeout", timeoutMs: 300 },
      },
    ]);
    const { container } = renderPanel();

    const boxes = await waitFor(() => {
      const found = panelCheckboxes(container);
      expect(found).toHaveLength(3);
      return found;
    });

    expect(boxes.map((box) => box.checked)).toEqual([false, true, true]);
  });
});
