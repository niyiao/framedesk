import { createSchema } from "graphql-yoga";
import { type GraphQLContext, resolvers } from "./resolvers";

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

type ServerContext = Record<string, unknown>;

export const schema = createSchema<ServerContext & GraphQLContext>({
  resolvers,
  typeDefs,
});
