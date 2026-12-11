import { join } from 'path';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';

const DEFAULT_USERS_QUERY = `query GetUsers {
  users(
    page: 1
    pageSize: 8
    sortBy: CREATED_AT
    sortDirection: DESC
  ) {
    id
    username
    email
    firstName
    lastName
    isBanned
    createdAt
  }
}`;

export const graphqlConfig: ApolloDriverConfig = {
  driver: ApolloDriver,
  autoSchemaFile: join(process.cwd(), 'apps/main/schema.gql'),
  sortSchema: true,
  playground: true,
  introspection: true,
  path: '/graphql',
  subscriptions: {
    'graphql-ws': true,
  },
  fieldResolverEnhancers: ['guards'],
  context: ({ req, res }: { req: any; res: any }) => ({ req, res }),
};
