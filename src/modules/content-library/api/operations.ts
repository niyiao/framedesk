import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import { gql } from "urql";

import type { ContentItem } from "@/server/types";
import type { WorkspaceSummary } from "@/shared/api/operations";

export type WorkspaceContentQueryResult = {
  workspace: (WorkspaceSummary & { items: ContentItem[] }) | null;
};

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
` as TypedDocumentNode<WorkspaceContentQueryResult, { workspaceId: string }>;
