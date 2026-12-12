import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  cacheExchange,
  createClient,
  fetchExchange,
  ssrExchange,
  UrqlProvider,
} from "@urql/next";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => {
  // @urql/next reads ServerInsertedHTMLContext during render; a plain context
  // object is enough because the injection registry only exists on the server.
  const { createContext } = await import("react");
  return { ServerInsertedHTMLContext: createContext(undefined) };
});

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
  const ssr = ssrExchange({ isClient: true });
  const client = createClient({
    url: "/api/gql",
    exchanges: [cacheExchange, ssr, fetchExchange],
    preferGetMethod: false,
  });
  return render(
    <UrqlProvider client={client} ssr={ssr}>
      <SimulationPanel workspaceId="ws-1" />
    </UrqlProvider>,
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
