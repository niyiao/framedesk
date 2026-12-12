import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cacheExchange, createClient, fetchExchange, Provider } from "urql";
import { afterEach, describe, expect, it, vi } from "vitest";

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

// an empty workspaces list keeps tweakpane out of the exercise: without a
// role to bind, the pane effect never runs and only the toggle is under test
function stubEmptyWorkspaces() {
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
      return gqlResponse({ data: { workspaces: [] } });
    }),
  );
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

afterEach(() => {
  cleanup();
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
});
