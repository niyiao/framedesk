import { GraphQLScalarType, Kind } from "graphql";
import { createSchema } from "graphql-yoga";
import { GraphQLContext, resolvers } from "./resolvers";

export const typeDefs = /* GraphQL */ `
  scalar DateTime

  enum Role {
    owner
    editor
    viewer
  }

  enum Permission {
    content_view
    content_edit
    content_publish
    content_unpublish
  }

  enum PublicationStatus {
    published
    unpublished
  }

  enum Visibility {
    public
    private
  }

  enum ProcessingStatus {
    processing
    ready
    failed
  }

  enum ContentType {
    video
    audio
    article
    image
  }

  type Workspace {
    name: String!
    id: ID!
    itemCount: Int!
    role: Role!
    permissions: [Permission!]!
    items: [ContentItem!]!
  }

  type ContentItem {
    id: ID!
    workspaceId: ID!
    title: String!
    thumbnail: String!
    contentType: ContentType!
    publicationStatus: PublicationStatus!
    visibility: Visibility!
    lastUpdated: DateTime!
    processingStatus: ProcessingStatus!
    workspace: Workspace!
  }

  type Query {
    workspaces: [Workspace!]!
    workspace(id: ID!): Workspace
    contentItems(workspaceId: ID!): [ContentItem!]!
    contentItem(id: ID!): ContentItem
  }

  input UpdateContentItemInput {
    title: String
    thumbnail: String
    visibility: Visibility
  }

  type Mutation {
    updateContentItem(id: ID!, input: UpdateContentItemInput!): ContentItem!
    publishContentItem(id: ID!): ContentItem!
    unpublishContentItem(id: ID!): ContentItem!
    updateWorkspaceRole(id: ID!, role: Role!): Workspace!
  }
`;

function toIsoString(value: unknown): string {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw new Error(
      `DateTime must be an ISO 8601 string, received: ${JSON.stringify(value)}`,
    );
  }
  return value;
}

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

type ServerContext = Record<string, unknown>;

export const schema = createSchema<ServerContext & GraphQLContext>({
  resolvers,
  typeDefs,
});
