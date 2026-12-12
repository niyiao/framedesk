import type { ContentItem, Permission } from "@/server/types";

export type PublicationState = Pick<
  ContentItem,
  "publicationStatus" | "processingStatus"
>;

export function hasPermission(
  permissions: Permission[],
  permission: Permission,
): boolean {
  return permissions.includes(permission);
}

export function canEditContent(permissions: Permission[]): boolean {
  return hasPermission(permissions, "content_edit");
}

export function canPublishContent(
  item: PublicationState,
  permissions: Permission[],
): boolean {
  return (
    item.publicationStatus === "unpublished" &&
    item.processingStatus === "ready" &&
    hasPermission(permissions, "content_publish")
  );
}

export function canUnpublishContent(
  item: PublicationState,
  permissions: Permission[],
): boolean {
  return (
    item.publicationStatus === "published" &&
    hasPermission(permissions, "content_unpublish")
  );
}

// Shown in place of a hidden publish/unpublish action so the gap is explained.
export function publicationActionNote(
  item: PublicationState,
  permissions: Permission[],
): string | null {
  if (
    canPublishContent(item, permissions) ||
    canUnpublishContent(item, permissions)
  ) {
    return null;
  }
  const canChangePublication =
    hasPermission(permissions, "content_publish") ||
    hasPermission(permissions, "content_unpublish");
  if (!canChangePublication) {
    return "You don't have permission to change publication status.";
  }
  if (item.publicationStatus === "unpublished") {
    return item.processingStatus === "failed"
      ? "Publishing is unavailable until the processing failure is resolved."
      : "Publishing becomes available once processing completes.";
  }
  return null;
}
