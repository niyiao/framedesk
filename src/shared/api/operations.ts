import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import { gql } from "urql";

import type { Role } from "@/server/types";

export type WorkspaceSummary = {
  id: string;
  name: string;
  role: Role;
  itemCount: number;
};

export type WorkspacesQueryResult = {
  workspaces: WorkspaceSummary[];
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
` as TypedDocumentNode<WorkspacesQueryResult, Record<string, never>>;
