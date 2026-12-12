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

import type { ContentItem, Permission, Role } from "@/server/types";

const navState = vi.hoisted(() => ({
  pushes: [] as string[],
}));

vi.mock("next/navigation", async () => {
  // @urql/next reads ServerInsertedHTMLContext during render; a plain context
  // object is enough because the injection registry only exists on the server.
  const { createContext } = await import("react");
  return {
    ServerInsertedHTMLContext: createContext(undefined),
    useRouter: () => ({
      push: (url: string) => {
        navState.pushes.push(url);
      },
    }),
  };
});

import { ContentDetail } from "./content-detail";

const OWNER_PERMISSIONS: Permission[] = [
  "content_view",
  "content_edit",
  "content_publish",
  "content_unpublish",
];
const EDITOR_PERMISSIONS: Permission[] = ["content_view", "content_edit"];
const VIEWER_PERMISSIONS: Permission[] = ["content_view"];

function workspacesData(
  role: Role = "owner",
  permissions: Permission[] = OWNER_PERMISSIONS,
) {
  return {
    workspaces: [
      { id: "ws-1", name: "Circo Originals", role, permissions, itemCount: 1 },
      {
        id: "ws-2",
        name: "Lagos Studio Desk",
        role: "viewer",
        permissions: VIEWER_PERMISSIONS,
        itemCount: 1,
      },
    ],
  };
}

const WORKSPACES_DATA = workspacesData();

function detailItem(overrides: Partial<ContentItem> = {}) {
  return {
    id: "cnt-101",
    workspaceId: "ws-1",
    title: "Q4 Creator Economy Keynote",
    thumbnail: "https://example.com/keynote.jpg",
    contentType: "video",
    publicationStatus: "published",
    visibility: "public",
    lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    processingStatus: "ready",
    __typename: "ContentItem",
    ...overrides,
  };
}

const fetchCalls: Array<{
  query: string;
  variables: Record<string, unknown>;
}> = [];

type OperationStub = {
  match: string;
  kind?: "query" | "mutation";
  respond: () => unknown;
  errors?: Array<{
    message: string;
    extensions?: { code?: string };
  }>;
};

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

function stubGraphQL(operations: OperationStub[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        query?: string;
        variables?: Record<string, unknown>;
      };
      const query = body.query ?? "";
      fetchCalls.push({ query, variables: body.variables ?? {} });
      const operation = operations.find((candidate) =>
        query.includes(`${candidate.kind ?? "query"} ${candidate.match}`),
      );
      if (!operation) {
        throw new Error(`Unhandled GraphQL operation: ${query.slice(0, 80)}`);
      }
      if (operation.errors) {
        return gqlResponse({ errors: operation.errors }, 200);
      }
      return gqlResponse({ data: operation.respond() });
    }),
  );
}

function renderDetail(workspaceId = "ws-1", contentId = "cnt-101") {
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
      <ContentDetail workspaceId={workspaceId} contentId={contentId} />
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
  navState.pushes = [];
  fetchCalls.length = 0;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ContentDetail", () => {
  it("renders a published owner item with an unpublish action", async () => {
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      {
        match: "ContentDetail",
        respond: () => ({ contentItem: detailItem() }),
      },
    ]);

    renderDetail();

    expect(
      await screen.findByRole("button", { name: "Unpublish" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Save and publish" }),
    ).toBeNull();

    const title = screen.getByLabelText("Title");
    expect(title).toHaveValue("Q4 Creator Economy Keynote");
    expect(title).toBeEnabled();
    expect(
      screen.getByRole("switch", { name: "Toggle public visibility" }),
    ).toBeEnabled();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Replace thumbnail" }),
    ).toBeEnabled();
    expect(screen.getByText("Published")).toBeVisible();
    expect(screen.getByText("Public")).toBeVisible();
    expect(screen.getByText(/Video · Updated 2h ago · Ready/)).toBeVisible();
  });

  it("publishes an unpublished ready item, saving current edits first", async () => {
    let item = detailItem({
      publicationStatus: "unpublished",
      processingStatus: "ready",
    });
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      { match: "ContentDetail", respond: () => ({ contentItem: item }) },
      {
        match: "UpdateContentItem",
        kind: "mutation",
        respond: () => {
          item = { ...item, title: "Renamed Keynote" };
          return {
            updateContentItem: {
              id: item.id,
              title: item.title,
              thumbnail: item.thumbnail,
              visibility: item.visibility,
              lastUpdated: item.lastUpdated,
              publicationStatus: item.publicationStatus,
              processingStatus: item.processingStatus,
              __typename: "ContentItem",
            },
          };
        },
      },
      {
        match: "PublishContentItem",
        kind: "mutation",
        respond: () => {
          item = { ...item, publicationStatus: "published" };
          return {
            publishContentItem: {
              id: item.id,
              publicationStatus: "published",
              processingStatus: "ready",
              __typename: "ContentItem",
            },
          };
        },
      },
    ]);

    renderDetail();

    expect(
      await screen.findByRole("button", { name: "Save draft" }),
    ).toBeEnabled();

    const title = await screen.findByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Renamed Keynote");

    await userEvent.click(
      await screen.findByRole("button", { name: "Save and publish" }),
    );

    const updateCall = fetchCalls.find((call) =>
      call.query.includes("mutation UpdateContentItem"),
    );
    expect(updateCall?.variables).toEqual({
      id: "cnt-101",
      input: { title: "Renamed Keynote", visibility: "public" },
    });
    const publishCall = fetchCalls.find((call) =>
      call.query.includes("mutation PublishContentItem"),
    );
    expect(publishCall?.variables).toEqual({ id: "cnt-101" });
    // the draft is saved before the publish goes out
    expect(
      fetchCalls.findIndex((call) =>
        call.query.includes("mutation UpdateContentItem"),
      ),
    ).toBeLessThan(
      fetchCalls.findIndex((call) =>
        call.query.includes("mutation PublishContentItem"),
      ),
    );

    expect(
      await screen.findByRole("button", { name: "Unpublish" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Save and publish" }),
    ).toBeNull();
  });

  it("unpublishes a published item and offers publish again", async () => {
    let item = detailItem();
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      { match: "ContentDetail", respond: () => ({ contentItem: item }) },
      {
        match: "UnpublishContentItem",
        kind: "mutation",
        respond: () => {
          item = { ...item, publicationStatus: "unpublished" };
          return {
            unpublishContentItem: {
              id: item.id,
              publicationStatus: "unpublished",
              processingStatus: "ready",
              __typename: "ContentItem",
            },
          };
        },
      },
    ]);

    renderDetail();

    await userEvent.click(
      await screen.findByRole("button", { name: "Unpublish" }),
    );

    const unpublishCall = fetchCalls.find((call) =>
      call.query.includes("mutation UnpublishContentItem"),
    );
    expect(unpublishCall?.variables).toEqual({ id: "cnt-101" });
    expect(
      await screen.findByRole("button", { name: "Save and publish" }),
    ).toBeVisible();
  });

  it("hides publish while an item is still processing", async () => {
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      {
        match: "ContentDetail",
        respond: () => ({
          contentItem: detailItem({
            publicationStatus: "unpublished",
            processingStatus: "processing",
          }),
        }),
      },
    ]);

    renderDetail();

    expect(
      screen.queryByRole("button", { name: "Save and publish" }),
    ).toBeNull();
    expect(
      await screen.findByText(
        "Publishing becomes available once processing completes.",
      ),
    ).toBeVisible();
    // owner can still edit while processing
    expect(screen.getByLabelText("Title")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  it("renders the viewer state fully disabled without publish actions", async () => {
    stubGraphQL([
      {
        match: "Workspaces",
        respond: () => workspacesData("viewer", VIEWER_PERMISSIONS),
      },
      {
        match: "ContentDetail",
        respond: () => ({
          contentItem: detailItem(),
        }),
      },
    ]);

    renderDetail();

    expect(await screen.findByText("Content controls")).toBeVisible();
    expect(
      screen.getByText(
        "You don't have permission to change publication status.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Save and publish" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Unpublish" })).toBeNull();
    expect(screen.getByLabelText("Title")).toBeDisabled();
    expect(
      screen.getByRole("switch", { name: "Toggle public visibility" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Replace thumbnail" }),
    ).toBeDisabled();
  });

  it("lets editors edit content but hides publication actions", async () => {
    stubGraphQL([
      {
        match: "Workspaces",
        respond: () => workspacesData("editor", EDITOR_PERMISSIONS),
      },
      {
        match: "ContentDetail",
        respond: () => ({
          contentItem: detailItem({
            publicationStatus: "unpublished",
          }),
        }),
      },
    ]);

    renderDetail();

    expect(await screen.findByLabelText("Title")).toBeEnabled();
    expect(
      screen.getByText(
        "You don't have permission to change publication status.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Save and publish" }),
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  it("saves title and visibility changes through the mutation", async () => {
    let item = detailItem({ publicationStatus: "unpublished" });
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      { match: "ContentDetail", respond: () => ({ contentItem: item }) },
      {
        match: "UpdateContentItem",
        kind: "mutation",
        respond: () => {
          item = { ...item, title: "Renamed Keynote", visibility: "private" };
          return {
            updateContentItem: {
              id: item.id,
              title: item.title,
              thumbnail: item.thumbnail,
              visibility: "private",
              lastUpdated: item.lastUpdated,
              publicationStatus: item.publicationStatus,
              processingStatus: item.processingStatus,
              __typename: "ContentItem",
            },
          };
        },
      },
    ]);

    renderDetail();

    const title = await screen.findByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Renamed Keynote");
    await userEvent.click(
      screen.getByRole("switch", { name: "Toggle public visibility" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));

    const updateCall = fetchCalls.find((call) =>
      call.query.includes("mutation UpdateContentItem"),
    );
    expect(updateCall?.variables).toEqual({
      id: "cnt-101",
      input: { title: "Renamed Keynote", visibility: "private" },
    });

    await screen.findByText("Private visibility");
    expect(await screen.findByRole("button", { name: "Saved" })).toBeVisible();
    expect(screen.getByText("Renamed Keynote")).toBeVisible();
  });

  it("previews a replaced thumbnail and persists it on save", async () => {
    const item = detailItem({ publicationStatus: "unpublished" });
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      { match: "ContentDetail", respond: () => ({ contentItem: item }) },
      {
        match: "UpdateContentItem",
        kind: "mutation",
        respond: () => item,
      },
    ]);

    renderDetail();

    const fileInput = await screen.findByLabelText(
      "Choose replacement thumbnail",
    );
    expect(fileInput).toBeInTheDocument();
    const file = new File(["fake-image-bytes"], "replacement.png", {
      type: "image/png",
    });
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      expect(
        screen.getByRole("img", { name: "Q4 Creator Economy Keynote" }),
      ).toHaveAttribute("src", expect.stringMatching(/^data:image\/png/));
    });

    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));

    const updateCall = fetchCalls.find((call) =>
      call.query.includes("mutation UpdateContentItem"),
    );
    expect(updateCall?.variables).toMatchObject({
      id: "cnt-101",
      input: { thumbnail: expect.stringMatching(/^data:image\/png/) },
    });
  });

  it("shows a not-found panel for an unknown item", async () => {
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      { match: "ContentDetail", respond: () => ({ contentItem: null }) },
    ]);

    renderDetail();

    expect(
      await screen.findByRole("heading", { name: "Content not found" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Back to library" }),
    ).toHaveAttribute("href", "/workspace/ws-1");
  });

  it("shows a not-found panel when the item belongs to another workspace", async () => {
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      {
        match: "ContentDetail",
        respond: () => ({ contentItem: detailItem() }),
      },
    ]);

    renderDetail("ws-2");

    expect(
      await screen.findByRole("heading", { name: "Content not found" }),
    ).toBeVisible();
  });

  it("surfaces mutation errors inline", async () => {
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      {
        match: "ContentDetail",
        respond: () => ({
          contentItem: detailItem({
            publicationStatus: "unpublished",
            processingStatus: "ready",
          }),
        }),
      },
      {
        match: "UpdateContentItem",
        kind: "mutation",
        respond: () => ({
          updateContentItem: {
            id: "cnt-101",
            title: "Q4 Creator Economy Keynote",
            thumbnail: "https://example.com/keynote.jpg",
            visibility: "public",
            lastUpdated: new Date().toISOString(),
            publicationStatus: "unpublished",
            processingStatus: "ready",
            __typename: "ContentItem",
          },
        }),
      },
      {
        match: "PublishContentItem",
        kind: "mutation",
        respond: () => ({}),
        errors: [{ message: "Role owner lacks content_publish" }],
      },
    ]);

    renderDetail();

    await userEvent.click(
      await screen.findByRole("button", { name: "Save and publish" }),
    );

    const workspacesBefore = fetchCalls.filter((call) =>
      call.query.includes("query Workspaces"),
    ).length;

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Role owner lacks content_publish",
    );
    // a non-FORBIDDEN failure says nothing about permissions — no refetch
    expect(
      fetchCalls.filter((call) => call.query.includes("query Workspaces")),
    ).toHaveLength(workspacesBefore);
  });

  it("reloads workspace permissions when a mutation is rejected as FORBIDDEN", async () => {
    let workspacesFetches = 0;
    stubGraphQL([
      {
        match: "Workspaces",
        respond: () => {
          workspacesFetches += 1;
          return workspacesFetches === 1
            ? workspacesData()
            : workspacesData("viewer", VIEWER_PERMISSIONS);
        },
      },
      {
        match: "ContentDetail",
        respond: () => ({
          contentItem: detailItem({
            publicationStatus: "unpublished",
            processingStatus: "ready",
          }),
        }),
      },
      {
        match: "UpdateContentItem",
        kind: "mutation",
        respond: () => ({
          updateContentItem: {
            id: "cnt-101",
            title: "Q4 Creator Economy Keynote",
            thumbnail: "https://example.com/keynote.jpg",
            visibility: "public",
            lastUpdated: new Date().toISOString(),
            publicationStatus: "unpublished",
            processingStatus: "ready",
            __typename: "ContentItem",
          },
        }),
      },
      {
        match: "PublishContentItem",
        kind: "mutation",
        respond: () => ({}),
        errors: [
          {
            message: "Role viewer on workspace ws-1 lacks content_publish",
            extensions: { code: "FORBIDDEN" },
          },
        ],
      },
    ]);

    renderDetail();

    await userEvent.click(
      await screen.findByRole("button", { name: "Save and publish" }),
    );

    const workspacesBefore = fetchCalls.filter((call) =>
      call.query.includes("query Workspaces"),
    ).length;

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Role viewer on workspace ws-1 lacks content_publish",
    );
    // the permission reload drops the publish affordances and locks the form
    expect(
      await screen.findByText(
        "You don't have permission to change publication status.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Save and publish" }),
    ).toBeNull();
    expect(screen.getByLabelText("Title")).toBeDisabled();

    // exactly one permission reload on top of the initial mount fetches
    expect(
      fetchCalls.filter((call) => call.query.includes("query Workspaces")),
    ).toHaveLength(workspacesBefore + 1);
    // the item is refetched only once, by the cache invalidation after the
    // successful save — the FORBIDDEN publish itself refetches nothing
    expect(
      fetchCalls.filter((call) => call.query.includes("query ContentDetail")),
    ).toHaveLength(2);
  });

  it("reloads the item when a mutation result is uncertain, without retrying it", async () => {
    // the server applies the publish while the client's response is lost
    let item = detailItem({
      publicationStatus: "unpublished",
      processingStatus: "ready",
    });
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      { match: "ContentDetail", respond: () => ({ contentItem: item }) },
      {
        match: "UpdateContentItem",
        kind: "mutation",
        respond: () => ({
          updateContentItem: {
            id: "cnt-101",
            title: item.title,
            thumbnail: item.thumbnail,
            visibility: item.visibility,
            lastUpdated: item.lastUpdated,
            publicationStatus: item.publicationStatus,
            processingStatus: item.processingStatus,
            __typename: "ContentItem",
          },
        }),
      },
      {
        match: "PublishContentItem",
        kind: "mutation",
        respond: () => {
          item = { ...item, publicationStatus: "published" };
          throw new Error(
            "simulated timeout: the PublishContentItem response never reached the client",
          );
        },
      },
    ]);

    renderDetail();

    await userEvent.click(
      await screen.findByRole("button", { name: "Save and publish" }),
    );

    // the lost response is reported as uncertain, not as success or failure
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't confirm the result of this action.",
    );
    // ground truth replaces the stale local state
    expect(
      await screen.findByRole("button", { name: "Unpublish" }),
    ).toBeVisible();
    expect(screen.getByText("Published")).toBeVisible();
    // the publish is never blindly repeated: exactly one attempt went out
    expect(
      fetchCalls.filter((call) =>
        call.query.includes("mutation PublishContentItem"),
      ),
    ).toHaveLength(1);
  });

  it("links back to the workspace library", async () => {
    stubGraphQL([
      { match: "Workspaces", respond: () => WORKSPACES_DATA },
      {
        match: "ContentDetail",
        respond: () => ({ contentItem: detailItem() }),
      },
    ]);

    renderDetail();

    expect(await screen.findByRole("link", { name: "Back" })).toHaveAttribute(
      "href",
      "/workspace/ws-1",
    );
    expect(
      screen.getByRole("link", { name: "Content library" }),
    ).toHaveAttribute("href", "/workspace/ws-1");
  });
});
