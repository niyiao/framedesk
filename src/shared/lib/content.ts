import type { ContentType, Role } from "@/server/types";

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

export function contentTypeLabel(contentType: ContentType): string {
  return CONTENT_TYPE_LABELS[contentType];
}

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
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
