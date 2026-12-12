import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import { gql } from "urql";

import type { ContentItem, Role } from "@/server/types";

export type WorkspaceSummary = {
  id: string;
  name: string;
  role: Role;
  itemCount: number;
};

export type WorkspacesQueryResult = {
  workspaces: WorkspaceSummary[];
};

export type WorkspaceContentQueryResult = {
  workspace: (WorkspaceSummary & { items: ContentItem[] }) | null;
};

export const WorkspacesDocument = gql`
  query Workspaces {
    workspaces {
      id
      name
      role
      itemCount
    }
  }
` as unknown as TypedDocumentNode<WorkspacesQueryResult, Record<string, never>>;

export const WorkspaceContentDocument = gql`
  query WorkspaceContent($workspaceId: ID!) {
    workspace(id: $workspaceId) {
      id
      name
      role
      itemCount
      items {
        id
        title
        thumbnail
        contentType
        publicationStatus
        visibility
        lastUpdated
        processingStatus
      }
    }
  }
` as unknown as TypedDocumentNode<
  WorkspaceContentQueryResult,
  { workspaceId: string }
>;
