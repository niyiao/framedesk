import { describe, expect, it } from "vitest";

import type { Role } from "@/server/types";

import { contentTypeLabel, formatTimeAgo, roleLabel } from "./content";

const FIXED_NOW = Date.parse("2026-12-11T12:00:00Z");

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
