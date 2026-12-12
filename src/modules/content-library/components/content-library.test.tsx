import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  cacheExchange,
  createClient,
  fetchExchange,
  ssrExchange,
  UrqlProvider,
} from "@urql/next";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { ContentItem } from "@/server/types";

const navState = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  replaces: [] as Array<{ url: string; options?: unknown }>,
  pushes: [] as string[],
}));

vi.mock("next/navigation", async () => {
  // @urql/next reads ServerInsertedHTMLContext during render; a plain context
  // object is enough because the injection registry only exists on the server.
  const { createContext } = await import("react");
  return {
    ServerInsertedHTMLContext: createContext(undefined),
    useRouter: () => ({
      replace: (url: string, options?: unknown) => {
        navState.replaces.push({ url, options });
      },
      push: (url: string) => {
        navState.pushes.push(url);
      },
    }),
    useSearchParams: () => navState.searchParams,
    usePathname: () => "/workspace/ws-1",
  };
});

import { ContentLibrary } from "./content-library";

const WORKSPACES_DATA = {
  workspaces: [
    { id: "ws-1", name: "Circo Originals", role: "owner", itemCount: 3 },
    { id: "ws-2", name: "Lagos Studio Desk", role: "editor", itemCount: 1 },
  ],
};

const item = (overrides: Partial<ContentItem> = {}): ContentItem =>
  ({
    id: "cnt-101",
    workspaceId: "ws-1",
    title: "Q4 Creator Economy Keynote",
    thumbnail: "https://example.com/keynote.jpg",
    contentType: "video",
    publicationStatus: "published",
    visibility: "public",
    lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    processingStatus: "ready",
    ...overrides,
  }) as ContentItem;

function workspaceData(items: ContentItem[]) {
  return {
    workspace: {
      id: "ws-1",
      name: "Circo Originals",
      role: "owner",
      itemCount: items.length,
      items,
    },
  };
}

function gqlResponse(payload: unknown, status = 200) {
  const body = JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: {
      get: (name: string) =>
        name.toLowerCase() === "content-type" ? "application/json" : null,
    },
    text: async () => body,
    json: async () => JSON.parse(body),
  };
}

function stubGraphQL(operations: Array<{ match: string; data: unknown }>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as { query?: string };
      const query = body.query ?? "";
      const operation = operations.find((candidate) =>
        query.includes(`query ${candidate.match}`),
      );
      if (!operation) {
        throw new Error(`Unhandled GraphQL operation: ${query.slice(0, 80)}`);
      }
      return gqlResponse({ data: operation.data });
    }),
  );
}

function renderLibrary() {
  // Mirrors the app provider: suspense client + ssr exchange, so queries
  // suspend behind the component's Suspense boundaries instead of surfacing
  // fetching flags.
  const ssr = ssrExchange({ isClient: true });
  const client = createClient({
    url: "/api/gql",
    exchanges: [cacheExchange, ssr, fetchExchange],
    preferGetMethod: false,
    suspense: true,
  });
  return render(
    <UrqlProvider client={client} ssr={ssr}>
      <ContentLibrary workspaceId="ws-1" />
    </UrqlProvider>,
  );
}

beforeAll(() => {
  // radix pointer-capture and scroll APIs missing in jsdom
  Element.prototype.hasPointerCapture ??= vi.fn();
  Element.prototype.releasePointerCapture ??= vi.fn();
  Element.prototype.scrollIntoView ??= vi.fn();
});

beforeEach(() => {
  navState.searchParams = new URLSearchParams();
  navState.replaces = [];
  navState.pushes = [];
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ContentLibrary", () => {
  it("renders the workspace shell and content items", async () => {
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      {
        match: "WorkspaceContent",
        data: workspaceData([
          item(),
          item({
            id: "cnt-102",
            title: "Direct-to-Audience Audio Briefing Ep. 14",
            contentType: "audio",
            visibility: "private",
            publicationStatus: "unpublished",
            processingStatus: "processing",
          }),
          item({
            id: "cnt-103",
            title: "16mm Post-Production Color Notes",
            contentType: "article",
            visibility: "private",
            publicationStatus: "unpublished",
            processingStatus: "failed",
          }),
        ]),
      },
    ]);

    renderLibrary();

    expect(
      await screen.findByRole("heading", { name: "Content library" }),
    ).toBeVisible();

    // one element per item — it responsively morphs between list row and card
    expect(await screen.findByText("Q4 Creator Economy Keynote")).toBeVisible();
    expect(screen.getByText("Published")).toBeVisible();
    expect(screen.getAllByText("Unpublished")).toHaveLength(2);
    expect(screen.getByText("Processing")).toBeVisible();
    expect(screen.getByText("Failed")).toBeVisible();
    expect(screen.getAllByText(/Updated 2h ago/)).toHaveLength(3);

    expect(
      screen.getByText("3 shown · 3 total", { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Switch workspace" }),
    ).toHaveTextContent("Circo Originals");
    // no filters are set, so the filter bar offers no clear action
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("filters items from the URL search params", async () => {
    navState.searchParams = new URLSearchParams("type=audio");
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      {
        match: "WorkspaceContent",
        data: workspaceData([
          item(),
          item({
            id: "cnt-102",
            title: "Direct-to-Audience Audio Briefing Ep. 14",
            contentType: "audio",
          }),
        ]),
      },
    ]);

    renderLibrary();

    expect(
      await screen.findByText("Direct-to-Audience Audio Briefing Ep. 14"),
    ).toBeVisible();
    expect(screen.queryByText("Q4 Creator Economy Keynote")).toBeNull();
    expect(screen.getByText(/1 shown · 2 total/)).toBeInTheDocument();
  });

  it("shows the empty state and clears filters back to the bare route", async () => {
    navState.searchParams = new URLSearchParams("q=nothing-matches");
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      { match: "WorkspaceContent", data: workspaceData([item()]) },
    ]);

    renderLibrary();

    expect(
      await screen.findByRole("heading", { name: "No matching content" }),
    ).toBeVisible();

    // one in the filter bar, one in the empty-state panel
    const clearButtons = await screen.findAllByRole("button", {
      name: "Clear filters",
    });
    expect(clearButtons).toHaveLength(2);

    await userEvent.click(clearButtons[0]);
    await userEvent.click(clearButtons[1]);

    expect(navState.replaces).toEqual([
      { url: "/workspace/ws-1", options: { scroll: false } },
      { url: "/workspace/ws-1", options: { scroll: false } },
    ]);
  });

  it("clears filters from the filter bar while items are shown", async () => {
    navState.searchParams = new URLSearchParams("type=audio");
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      {
        match: "WorkspaceContent",
        data: workspaceData([
          item(),
          item({
            id: "cnt-102",
            title: "Direct-to-Audience Audio Briefing Ep. 14",
            contentType: "audio",
          }),
        ]),
      },
    ]);

    renderLibrary();

    await userEvent.click(
      await screen.findByRole("button", { name: "Clear filters" }),
    );

    expect(navState.replaces).toEqual([
      { url: "/workspace/ws-1", options: { scroll: false } },
    ]);
  });

  it("debounces search input into a URL replace", async () => {
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      { match: "WorkspaceContent", data: workspaceData([item()]) },
    ]);

    renderLibrary();
    const search = await screen.findByLabelText("Search content by title");
    await userEvent.type(search, "keynote");

    await waitFor(
      () => {
        expect(navState.replaces).toEqual([
          {
            url: "/workspace/ws-1?q=keynote",
            options: { scroll: false },
          },
        ]);
      },
      { timeout: 2_000 },
    );
  });

  it("navigates to another workspace from the switcher", async () => {
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      { match: "WorkspaceContent", data: workspaceData([item()]) },
    ]);

    renderLibrary();

    await userEvent.click(
      await screen.findByRole("button", { name: "Switch workspace" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: /Lagos Studio Desk/ }),
    );

    expect(navState.pushes).toEqual(["/workspace/ws-2"]);
  });

  it("shows an error panel when the content query fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? "{}")) as {
          query?: string;
        };
        if (body.query?.includes("query Workspaces")) {
          return gqlResponse({ data: WORKSPACES_DATA });
        }
        return gqlResponse({ errors: [{ message: "boom" }] }, 500);
      }),
    );

    renderLibrary();

    expect(
      await screen.findByRole("heading", { name: "Couldn't load content" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("shows a missing-workspace panel when the id is unknown", async () => {
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      { match: "WorkspaceContent", data: { workspace: null } },
    ]);

    renderLibrary();

    expect(
      await screen.findByRole("heading", { name: "Workspace not found" }),
    ).toBeVisible();
  });

  it("shows the no-items empty state without a clear-filters button", async () => {
    stubGraphQL([
      { match: "Workspaces", data: WORKSPACES_DATA },
      { match: "WorkspaceContent", data: workspaceData([]) },
    ]);

    renderLibrary();

    expect(
      await screen.findByRole("heading", { name: "No content yet" }),
    ).toBeVisible();
    expect(
      screen.getByText("This workspace currently has no items."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });
});
