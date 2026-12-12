import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import { gql } from "urql";

import type {
  ContentItem,
  Permission,
  Role,
  UpdateContentItemInput,
} from "@/server/types";

export type WorkspaceContext = {
  id: string;
  name: string;
  role: Role;
  permissions: Permission[];
};

export type ContentDetailView = ContentItem & {
  workspace: WorkspaceContext;
};

export type ContentDetailQueryResult = {
  contentItem: ContentDetailView | null;
};

export type PublishContentItemResult = {
  publishContentItem: Pick<
    ContentItem,
    "id" | "publicationStatus" | "processingStatus"
  >;
};

export type UnpublishContentItemResult = {
  unpublishContentItem: Pick<
    ContentItem,
    "id" | "publicationStatus" | "processingStatus"
  >;
};

export type UpdateContentItemResult = {
  updateContentItem: Pick<
    ContentItem,
    | "id"
    | "title"
    | "thumbnail"
    | "visibility"
    | "lastUpdated"
    | "publicationStatus"
    | "processingStatus"
  >;
};

export const ContentDetailDocument = gql`
  query ContentDetail($id: ID!) {
    contentItem(id: $id) {
      id
      workspaceId
      title
      thumbnail
      contentType
      publicationStatus
      visibility
      lastUpdated
      processingStatus
      workspace {
        id
        name
        role
        permissions
      }
    }
  }
` as TypedDocumentNode<ContentDetailQueryResult, { id: string }>;

export const PublishContentItemDocument = gql`
  mutation PublishContentItem($id: ID!) {
    publishContentItem(id: $id) {
      id
      publicationStatus
      processingStatus
    }
  }
` as TypedDocumentNode<PublishContentItemResult, { id: string }>;

export const UnpublishContentItemDocument = gql`
  mutation UnpublishContentItem($id: ID!) {
    unpublishContentItem(id: $id) {
      id
      publicationStatus
      processingStatus
    }
  }
` as TypedDocumentNode<UnpublishContentItemResult, { id: string }>;

export const UpdateContentItemDocument = gql`
  mutation UpdateContentItem($id: ID!, $input: UpdateContentItemInput!) {
    updateContentItem(id: $id, input: $input) {
      id
      title
      thumbnail
      visibility
      lastUpdated
      publicationStatus
      processingStatus
    }
  }
` as TypedDocumentNode<
  UpdateContentItemResult,
  { id: string; input: UpdateContentItemInput }
>;
