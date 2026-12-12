import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import { gql } from "urql";

import type { ContentItem } from "@/server/types";

export type WorkspaceContentQueryResult = {
  workspace: { items: ContentItem[] } | null;
};

export const WorkspaceContentDocument = gql`
  query WorkspaceContent($workspaceId: ID!) {
    workspace(id: $workspaceId) {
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
