import type { ContentItem, ContentType, Role } from "@/server/types";

import type { ContentFilters } from "../types";

const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  video: "Video",
  audio: "Audio",
  article: "Article",
  image: "Image",
};

const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

const UPDATED_WINDOW_DAYS: Record<
  Extract<ContentFilters["updated"], "24h" | "7d" | "30d">,
  number
> = {
  "24h": 1,
  "7d": 7,
  "30d": 30,
};

export type FilterOption<V extends string> = {
  value: V;
  label: string;
};

export const CONTENT_TYPE_FILTER_OPTIONS: FilterOption<
  ContentFilters["type"]
>[] = [
  { value: "all", label: "All types" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "article", label: "Article" },
  { value: "image", label: "Image" },
];

export const VISIBILITY_FILTER_OPTIONS: FilterOption<
  ContentFilters["visibility"]
>[] = [
  { value: "all", label: "Visibility" },
  { value: "public", label: "Public" },
  { value: "private", label: "Private" },
];

export const UPDATED_FILTER_OPTIONS: FilterOption<ContentFilters["updated"]>[] =
  [
    { value: "all", label: "Updated" },
    { value: "24h", label: "Last 24 hours" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
  ];

export const STATUS_FILTER_OPTIONS: FilterOption<ContentFilters["status"]>[] = [
  { value: "all", label: "Status" },
  { value: "ready", label: "Ready" },
  { value: "processing", label: "Processing" },
  { value: "failed", label: "Failed" },
];

export function contentTypeLabel(contentType: ContentType): string {
  return CONTENT_TYPE_LABELS[contentType];
}

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export function contentHref(workspaceId: string, contentId: string): string {
  return `/workspace/${workspaceId}/content/${contentId}`;
}

export function formatTimeAgo(isoTimestamp: string, now = Date.now()): string {
  const then = Date.parse(isoTimestamp);
  if (Number.isNaN(then)) {
    return "Unknown";
  }
  const elapsedMs = now - then;
  if (elapsedMs < 60_000) {
    return "just now";
  }
  const minutes = Math.floor(elapsedMs / 60_000);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 2) {
    return "Yesterday";
  }
  return `${days}d ago`;
}

export function parseContentFilters(
  searchParams: URLSearchParams,
): ContentFilters {
  return {
    q: searchParams.get("q")?.trim() ?? "",
    type: pickFilterValue(searchParams, "type", CONTENT_TYPE_FILTER_OPTIONS),
    visibility: pickFilterValue(
      searchParams,
      "visibility",
      VISIBILITY_FILTER_OPTIONS,
    ),
    updated: pickFilterValue(searchParams, "updated", UPDATED_FILTER_OPTIONS),
    status: pickFilterValue(searchParams, "status", STATUS_FILTER_OPTIONS),
  };
}

function pickFilterValue<V extends string>(
  searchParams: URLSearchParams,
  key: string,
  options: Array<FilterOption<V>>,
): V {
  const raw = searchParams.get(key);
  const match = options.find((option) => option.value === raw);
  return match ? match.value : ("all" as V);
}

export function buildContentSearchParams(filters: ContentFilters): string {
  const params = new URLSearchParams();
  if (filters.q) {
    params.set("q", filters.q);
  }
  if (filters.type !== "all") {
    params.set("type", filters.type);
  }
  if (filters.visibility !== "all") {
    params.set("visibility", filters.visibility);
  }
  if (filters.updated !== "all") {
    params.set("updated", filters.updated);
  }
  if (filters.status !== "all") {
    params.set("status", filters.status);
  }
  return params.toString();
}

export function hasActiveContentFilters(filters: ContentFilters): boolean {
  return (
    filters.q !== "" ||
    filters.type !== "all" ||
    filters.visibility !== "all" ||
    filters.updated !== "all" ||
    filters.status !== "all"
  );
}

export function applyContentFilters(
  items: ContentItem[],
  filters: ContentFilters,
  now = Date.now(),
): ContentItem[] {
  const query = filters.q.toLowerCase();
  return items.filter((item) => {
    if (query && !item.title.toLowerCase().includes(query)) {
      return false;
    }
    if (filters.type !== "all" && item.contentType !== filters.type) {
      return false;
    }
    if (
      filters.visibility !== "all" &&
      item.visibility !== filters.visibility
    ) {
      return false;
    }
    if (filters.status !== "all" && item.processingStatus !== filters.status) {
      return false;
    }
    const windowDays =
      filters.updated === "all"
        ? undefined
        : UPDATED_WINDOW_DAYS[filters.updated];
    if (
      windowDays !== undefined &&
      ageInDays(item.lastUpdated, now) > windowDays
    ) {
      return false;
    }
    return true;
  });
}

function ageInDays(isoTimestamp: string, now: number): number {
  const then = Date.parse(isoTimestamp);
  if (Number.isNaN(then)) {
    return Number.POSITIVE_INFINITY;
  }
  return (now - then) / 86_400_000;
}
