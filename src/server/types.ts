export type Role = "owner" | "editor" | "viewer";

export type Permission =
  | "content_view"
  | "content_edit"
  | "content_publish"
  | "content_unpublish";

export type PublicationStatus = "published" | "unpublished";
export type Visibility = "public" | "private";
export type ProcessingStatus = "processing" | "ready";

export type Workspace = {
  id: string;
  name: string;
  role: Role;
};

export type ContentItem = {
  id: string;
  workspaceId: string;
  title: string;
  thumbnail: string;
  publication_status: PublicationStatus;
  visibility: Visibility;
  last_updated: string;
  processing_status: ProcessingStatus;
};

export type DB = {
  workspaces: Workspace[];
  items: ContentItem[];
};

export type UpdateContentItemInput = {
  title?: string | null;
  thumbnail?: string | null;
  visibility?: Visibility | null;
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  viewer: ["content_view"],
  editor: ["content_view", "content_edit"],
  owner: [
    "content_view",
    "content_edit",
    "content_publish",
    "content_unpublish",
  ],
};
