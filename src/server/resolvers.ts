import { GraphQLError, GraphQLScalarType, Kind } from "graphql";
import { writeDbRecord } from "./jsonbin";
import {
  type ContentItem,
  type DB,
  type Permission,
  ROLE_PERMISSIONS,
  type Role,
  type UpdateContentItemInput,
  type Workspace,
} from "./types";

export type GraphQLContext = { db: DB };

function toIsoString(value: unknown): string {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw new Error(
      `DateTime must be an ISO 8601 string, received: ${JSON.stringify(value)}`,
    );
  }
  return value;
}

// lives here rather than in schema.ts so resolvers never imports from the
// schema module — the cycle puts the scalar in its TDZ during app boot
export const DateTimeScalar = new GraphQLScalarType({
  name: "DateTime",
  description: "ISO 8601 date-time string",
  coerceOutputValue: toIsoString,
  coerceInputValue: toIsoString,
  coerceInputLiteral: (ast) => {
    if (ast.kind !== Kind.STRING) {
      throw new Error(
        `DateTime must be a string literal, received kind: ${ast.kind}`,
      );
    }
    return toIsoString(ast.value);
  },
});

export const resolvers = {
  DateTime: DateTimeScalar,
  Query: {
    workspaces: (
      _parent: undefined,
      _args: Record<string, never>,
      { db }: GraphQLContext,
    ) => db.workspaces,
    workspace: (
      _parent: undefined,
      { id }: { id: string },
      { db }: GraphQLContext,
    ) => db.workspaces.find((workspace) => workspace.id === id) ?? null,
    contentItems: (
      _parent: undefined,
      { workspaceId }: { workspaceId: string },
      { db }: GraphQLContext,
    ) => itemsForWorkspace(db, workspaceId),
    contentItem: (
      _parent: undefined,
      { id }: { id: string },
      { db }: GraphQLContext,
    ) => db.items.find((item) => item.id === id) ?? null,
  },
  Mutation: {
    updateWorkspaceRole: async (
      _parent: undefined,
      { id, role }: { id: string; role: Role },
      { db }: GraphQLContext,
    ) => {
      // no permission gate: role changes exist only for the simulation panel
      const workspace = db.workspaces.find((candidate) => candidate.id === id);
      if (!workspace) {
        throw new GraphQLError(`Workspace ${id} not found`, {
          extensions: { code: "NOT_FOUND" },
        });
      }
      workspace.role = role;
      await writeDbRecord(db);
      return workspace;
    },
    updateContentItem: async (
      _parent: undefined,
      { id, input }: { id: string; input: UpdateContentItemInput },
      { db }: GraphQLContext,
    ) => {
      const item = authorizedItem(db, id, "content_edit");
      if (input.title != null) {
        item.title = input.title;
      }
      if (input.thumbnail != null) {
        item.thumbnail = input.thumbnail;
      }
      if (input.visibility != null) {
        item.visibility = input.visibility;
      }
      return touch(db, item);
    },
    publishContentItem: async (
      _parent: undefined,
      { id }: { id: string },
      { db }: GraphQLContext,
    ) => {
      const item = authorizedItem(db, id, "content_publish");
      if (item.publicationStatus === "published") {
        return item;
      }
      item.publicationStatus = "published";
      return touch(db, item);
    },
    unpublishContentItem: async (
      _parent: undefined,
      { id }: { id: string },
      { db }: GraphQLContext,
    ) => {
      const item = authorizedItem(db, id, "content_unpublish");
      if (item.publicationStatus === "unpublished") {
        return item;
      }
      item.publicationStatus = "unpublished";
      return touch(db, item);
    },
  },
  Workspace: {
    permissions: (workspace: Workspace): Permission[] =>
      ROLE_PERMISSIONS[workspace.role],
    itemCount: (
      workspace: Workspace,
      _args: Record<string, never>,
      { db }: GraphQLContext,
    ): number => itemsForWorkspace(db, workspace.id).length,
    items: (
      workspace: Workspace,
      _args: Record<string, never>,
      { db }: GraphQLContext,
    ): ContentItem[] => itemsForWorkspace(db, workspace.id),
  },
  ContentItem: {
    workspace: (
      item: ContentItem,
      _args: Record<string, never>,
      { db }: GraphQLContext,
    ): Workspace | null =>
      db.workspaces.find((workspace) => workspace.id === item.workspaceId) ??
      null,
  },
};

function itemsForWorkspace(db: DB, workspaceId: string): ContentItem[] {
  return db.items.filter((item) => item.workspaceId === workspaceId);
}

function authorizedItem(
  db: DB,
  id: string,
  permission: Permission,
): ContentItem {
  const item = db.items.find((candidate) => candidate.id === id);
  if (!item) {
    throw new GraphQLError(`ContentItem ${id} not found`, {
      extensions: { code: "NOT_FOUND" },
    });
  }
  const workspace = db.workspaces.find(
    (candidate) => candidate.id === item.workspaceId,
  );
  if (!workspace) {
    throw new GraphQLError(
      `Workspace ${item.workspaceId} not found for item ${id}`,
      { extensions: { code: "INTERNAL_SERVER_ERROR" } },
    );
  }
  if (!ROLE_PERMISSIONS[workspace.role].includes(permission)) {
    throw new GraphQLError(
      `Role ${workspace.role} on workspace ${workspace.id} lacks ${permission}`,
      { extensions: { code: "FORBIDDEN" } },
    );
  }
  return item;
}

async function touch(db: DB, item: ContentItem): Promise<ContentItem> {
  item.lastUpdated = new Date().toISOString();
  await writeDbRecord(db);
  return item;
}
