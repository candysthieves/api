import { join } from 'path';
import type { IncomingMessage } from 'node:http';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';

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
  context: ({
    req,
    res,
    extra,
    connectionParams,
  }: {
    req?: IncomingMessage;
    res?: unknown;
    extra?: { request: IncomingMessage };
    connectionParams?: Record<string, unknown>;
  }) => {
    const hasWebSocketRequest = !req && !!extra;
    if (!hasWebSocketRequest) return { req, res };

    const headers = { ...extra.request.headers };
    const authorization = connectionParams?.authorization;
    const shouldUseConnectionAuthorization =
      !headers.authorization && typeof authorization === 'string';
    if (shouldUseConnectionAuthorization) {
      headers.authorization = authorization;
    }

    return { req: { headers } };
  },
};
