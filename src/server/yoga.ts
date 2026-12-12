import { createSchema, createYoga } from "graphql-yoga";
import { getDb } from "./db";
import { type GraphQLContext, resolvers } from "./resolvers";
import { typeDefs } from "./schema";

type ServerContext = Record<string, unknown>;

const schema = createSchema<ServerContext & GraphQLContext>({
  resolvers,
  typeDefs,
});

const graphiqlDefaultQuery = /* GraphQL */ `
  query WorkspaceOverview {
    workspaces {
      name
      id
      role
      permissions
      itemCount
      items {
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
`;

export const yoga = createYoga<ServerContext, GraphQLContext>({
  schema,
  graphqlEndpoint: "/api/gql",
  graphiql: { defaultQuery: graphiqlDefaultQuery },
  maskedErrors: false,
  context: async () => ({ db: await getDb() }),
});
