import { describe, expect, it } from "vitest";

import type { ContentItem, Role } from "@/server/types";

import {
  applyContentFilters,
  buildContentSearchParams,
  contentTypeLabel,
  formatTimeAgo,
  hasActiveContentFilters,
  parseContentFilters,
  roleLabel,
} from "./filters";

const FIXED_NOW = Date.parse("2026-12-11T12:00:00Z");

const item = (overrides: Partial<ContentItem> = {}): ContentItem =>
  ({
    id: "cnt-1",
    workspaceId: "ws-1",
    title: "Test item",
    thumbnail: "https://example.com/thumb.jpg",
    contentType: "video",
    publicationStatus: "published",
    visibility: "public",
    lastUpdated: "2026-12-11T10:00:00Z",
    processingStatus: "ready",
    ...overrides,
  }) as ContentItem;

describe("formatTimeAgo", () => {
  it("formats elapsed time buckets", () => {
    const at = (iso: string) => formatTimeAgo(iso, FIXED_NOW);
    expect(at("2026-12-11T11:59:45Z")).toBe("just now");
    expect(at("2026-12-11T11:55:00Z")).toBe("5m ago");
    expect(at("2026-12-11T10:00:00Z")).toBe("2h ago");
    expect(at("2026-12-10T10:00:00Z")).toBe("Yesterday");
    expect(at("2026-12-08T12:00:00Z")).toBe("3d ago");
    expect(at("2026-11-27T12:00:00Z")).toBe("14d ago");
  });

  it("returns a fallback for unparseable timestamps", () => {
    expect(formatTimeAgo("not-a-date", FIXED_NOW)).toBe("Unknown");
  });
});

describe("applyContentFilters", () => {
  it("matches every item with default filters", () => {
    const items = [item(), item({ id: "cnt-2" })];
    expect(
      applyContentFilters(
        items,
        parseContentFilters(new URLSearchParams()),
        FIXED_NOW,
      ),
    ).toEqual(items);
  });

  it("matches titles case-insensitively", () => {
    const items = [
      item({ title: "Q4 Creator Economy Keynote" }),
      item({ id: "cnt-2", title: "Warehouse Cello Session" }),
    ];
    const filters = parseContentFilters(new URLSearchParams("q=keynote"));
    expect(applyContentFilters(items, filters, FIXED_NOW)).toEqual([items[0]]);
  });

  it("filters by content type, visibility, and processing status", () => {
    const items = [
      item(),
      item({
        id: "cnt-2",
        contentType: "audio",
        visibility: "private",
        processingStatus: "processing",
      }),
    ];

    const typeFilters = parseContentFilters(new URLSearchParams("type=audio"));
    expect(applyContentFilters(items, typeFilters, FIXED_NOW)).toEqual([
      items[1],
    ]);

    const visibilityFilters = parseContentFilters(
      new URLSearchParams("visibility=private"),
    );
    expect(applyContentFilters(items, visibilityFilters, FIXED_NOW)).toEqual([
      items[1],
    ]);

    const statusFilters = parseContentFilters(
      new URLSearchParams("status=failed"),
    );
    expect(applyContentFilters(items, statusFilters, FIXED_NOW)).toEqual([]);
  });

  it("filters by last-updated windows and drops invalid timestamps", () => {
    const items = [
      item({ id: "fresh", lastUpdated: "2026-12-11T11:00:00Z" }),
      item({ id: "stale", lastUpdated: "2026-12-08T12:00:00Z" }),
      item({ id: "broken", lastUpdated: "nope" }),
    ];

    expect(
      applyContentFilters(
        items,
        parseContentFilters(new URLSearchParams("updated=24h")),
        FIXED_NOW,
      ),
    ).toEqual([items[0]]);

    expect(
      applyContentFilters(
        items,
        parseContentFilters(new URLSearchParams("updated=7d")),
        FIXED_NOW,
      ),
    ).toEqual([items[0], items[1]]);
  });

  it("combines filters", () => {
    const items = [
      item({ id: "a", title: "Keynote cut", contentType: "video" }),
      item({
        id: "b",
        title: "Keynote audio",
        contentType: "audio",
        processingStatus: "processing",
      }),
    ];
    const filters = parseContentFilters(
      new URLSearchParams("q=keynote&type=audio&status=processing"),
    );
    expect(applyContentFilters(items, filters, FIXED_NOW)).toEqual([items[1]]);
  });
});

describe("parseContentFilters", () => {
  it("falls back to defaults for missing or unknown values", () => {
    const filters = parseContentFilters(
      new URLSearchParams("type=bogus&visibility=&updated=31d"),
    );
    expect(filters).toEqual({
      q: "",
      type: "all",
      visibility: "all",
      updated: "all",
      status: "all",
    });
  });

  it("reads valid filter values and trims the query", () => {
    const filters = parseContentFilters(
      new URLSearchParams(
        "q=%20%20keynote%20%20&type=video&visibility=public&updated=7d&status=failed",
      ),
    );
    expect(filters).toEqual({
      q: "keynote",
      type: "video",
      visibility: "public",
      updated: "7d",
      status: "failed",
    });
  });
});

describe("buildContentSearchParams", () => {
  it("omits default filter values", () => {
    expect(
      buildContentSearchParams(parseContentFilters(new URLSearchParams())),
    ).toBe("");
  });

  it("serializes non-default filter values", () => {
    const params = buildContentSearchParams({
      q: "keynote",
      type: "video",
      visibility: "all",
      updated: "24h",
      status: "all",
    });
    expect(params).toBe("q=keynote&type=video&updated=24h");
  });
});

describe("hasActiveContentFilters", () => {
  it("is false for default filters", () => {
    expect(
      hasActiveContentFilters(parseContentFilters(new URLSearchParams())),
    ).toBe(false);
  });

  it("is true when any filter is set", () => {
    const from = (query: string) =>
      hasActiveContentFilters(parseContentFilters(new URLSearchParams(query)));
    expect(from("q=x")).toBe(true);
    expect(from("type=video")).toBe(true);
    expect(from("visibility=private")).toBe(true);
    expect(from("updated=24h")).toBe(true);
    expect(from("status=failed")).toBe(true);
  });
});

describe("labels", () => {
  it("maps content types to display labels", () => {
    expect(contentTypeLabel("video")).toBe("Video");
    expect(contentTypeLabel("audio")).toBe("Audio");
    expect(contentTypeLabel("article")).toBe("Article");
    expect(contentTypeLabel("image")).toBe("Image");
  });

  it("maps roles to display labels", () => {
    const roles: Role[] = ["owner", "editor", "viewer"];
    expect(roles.map(roleLabel)).toEqual(["Owner", "Editor", "Viewer"]);
  });
});
