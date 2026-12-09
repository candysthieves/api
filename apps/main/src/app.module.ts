import { join } from 'node:path';
import { CqrsModule } from '@nestjs/cqrs';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
// импорт configModule должен быть в самом верху
import { configModule } from './setup/config.js';
import { Module } from '@nestjs/common';
import { UserAccountsModule } from './modules/user-accounts/user-accounts.module.js';
import { AppController } from './app.controller.js';
import { CoreModule } from './core/core.module.js';
import { TestController } from './test.controller.js';
import { PrismaModule } from './infrastructure/prisma/prisma.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { AdminModule } from './modules/admin/admin.module.js';

@Module({
  imports: [
    configModule,
    ScheduleModule.forRoot(),
    PrismaModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'apps/main/schema.gql'),
      sortSchema: true,
      playground: true,
      path: '/graphql',
      fieldResolverEnhancers: ['guards'],
      context: ({ req, res }: { req: any; res: any }) => ({ req, res }),
    }),
    CoreModule,
    CqrsModule.forRoot(),
    UserAccountsModule,
    PaymentsModule,
    NotificationsModule,
    AdminModule,
  ],
  controllers:
    process.env.NODE_ENV === 'testing'
      ? [AppController, TestController]
      : [AppController],
})
export class AppModule {}
