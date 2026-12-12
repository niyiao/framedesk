import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ContentItem, DB, Role, Workspace } from "./types";

vi.mock("./jsonbin", () => ({
  readDbRecord: vi.fn(),
  writeDbRecord: vi.fn(),
}));

import { writeDbRecord } from "./jsonbin";
import { resolvers } from "./resolvers";

const workspace = (overrides: Partial<Workspace> = {}): Workspace => ({
  id: "ws-1",
  name: "Circo Originals",
  role: "owner",
  ...overrides,
});

const item = (overrides: Partial<ContentItem> = {}): ContentItem => ({
  id: "cnt-101",
  workspaceId: "ws-1",
  title: "Q4 Creator Economy Keynote",
  thumbnail: "https://example.com/keynote.jpg",
  contentType: "video",
  publicationStatus: "published",
  visibility: "public",
  lastUpdated: new Date().toISOString(),
  processingStatus: "ready",
  ...overrides,
});

function makeDb(overrides: { role?: Role; items?: ContentItem[] } = {}): DB {
  return {
    workspaces: [workspace({ role: overrides.role ?? "owner" })],
    items: overrides.items ?? [item()],
  };
}

const ctx = (db: DB) => ({ db });

beforeEach(() => {
  vi.mocked(writeDbRecord).mockClear();
});

describe("updateWorkspaceRole", () => {
  it("lets an owner change the role and persists", async () => {
    const db = makeDb({ role: "owner" });

    const result = await resolvers.Mutation.updateWorkspaceRole(
      undefined,
      { id: "ws-1", role: "editor" },
      ctx(db),
    );

    expect(result.role).toBe("editor");
    expect(db.workspaces[0]?.role).toBe("editor");
    expect(writeDbRecord).toHaveBeenCalledWith(db);
  });

  it("lets any current role change the role — the mutation exists only for the simulation panel", async () => {
    const db = makeDb({ role: "viewer" });

    const result = await resolvers.Mutation.updateWorkspaceRole(
      undefined,
      { id: "ws-1", role: "owner" },
      ctx(db),
    );

    expect(result.role).toBe("owner");
    expect(db.workspaces[0]?.role).toBe("owner");
    expect(writeDbRecord).toHaveBeenCalledWith(db);
  });

  it("rejects unknown workspaces", async () => {
    const db = makeDb();

    await expect(
      resolvers.Mutation.updateWorkspaceRole(
        undefined,
        { id: "ws-x", role: "owner" },
        ctx(db),
      ),
    ).rejects.toMatchObject({ extensions: { code: "NOT_FOUND" } });
  });
});

describe("content mutation permission checks", () => {
  it("lets an owner publish and persists", async () => {
    const db = makeDb({
      items: [
        item({ publicationStatus: "unpublished", processingStatus: "ready" }),
      ],
    });

    const result = await resolvers.Mutation.publishContentItem(
      undefined,
      { id: "cnt-101" },
      ctx(db),
    );

    expect(result.publicationStatus).toBe("published");
    expect(writeDbRecord).toHaveBeenCalledWith(db);
  });

  it("forbids publishing from a viewer role", async () => {
    const db = makeDb({
      role: "viewer",
      items: [
        item({ publicationStatus: "unpublished", processingStatus: "ready" }),
      ],
    });

    await expect(
      resolvers.Mutation.publishContentItem(
        undefined,
        { id: "cnt-101" },
        ctx(db),
      ),
    ).rejects.toMatchObject({
      message: "Role viewer on workspace ws-1 lacks content_publish",
      extensions: { code: "FORBIDDEN" },
    });
    expect(db.items[0]?.publicationStatus).toBe("unpublished");
  });

  it("forbids unpublishing from an editor role", async () => {
    const db = makeDb({ role: "editor" });

    await expect(
      resolvers.Mutation.unpublishContentItem(
        undefined,
        { id: "cnt-101" },
        ctx(db),
      ),
    ).rejects.toMatchObject({
      message: "Role editor on workspace ws-1 lacks content_unpublish",
      extensions: { code: "FORBIDDEN" },
    });
  });

  it("forbids edits from a viewer role", async () => {
    const db = makeDb({ role: "viewer" });

    await expect(
      resolvers.Mutation.updateContentItem(
        undefined,
        { id: "cnt-101", input: { title: "Nope" } },
        ctx(db),
      ),
    ).rejects.toMatchObject({
      message: "Role viewer on workspace ws-1 lacks content_edit",
      extensions: { code: "FORBIDDEN" },
    });
    expect(db.items[0]?.title).toBe("Q4 Creator Economy Keynote");
  });

  it("rejects mutations for unknown items", async () => {
    const db = makeDb();

    await expect(
      resolvers.Mutation.updateContentItem(
        undefined,
        { id: "cnt-x", input: { title: "Nope" } },
        ctx(db),
      ),
    ).rejects.toMatchObject({ extensions: { code: "NOT_FOUND" } });
  });
});
