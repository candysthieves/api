import { Module } from '@nestjs/common';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { AdminAuthController } from './api/controllers/admin-auth.controller.js';
import { AdminPermissionsController } from './api/controllers/admin-permissions.controller.js';
import { AdminUsersController } from './api/controllers/admin-users.controller.js';
import { PermissionsGuard } from './api/guards/permissions.guard.js';
import { AdminRefreshTokenGuard } from './api/guards/admin-refresh-token.guard.js';
import { AdminGuard } from './api/guards/admin.guard.js';
import { AdminProfileQueryHandler } from './application/query-handler/auth/admin-profile.query-handler.js';
import { GetPermissionsQueryHandler } from './application/query-handler/permissions/get-permissions.query-handler.js';
import { AdminAuthSessionService } from './application/services/admin-auth-session.service.js';
import { AdminLoginUseCase } from './application/use-cases/auth-use-cases/admin-login.usecase.js';
import { AdminLogoutUseCase } from './application/use-cases/auth-use-cases/admin-logout.usecase.js';
import { AdminRefreshTokenUseCase } from './application/use-cases/auth-use-cases/admin-refresh-token.usecase.js';
import { AdminSessionsRepository } from './infrastructure/repositories/admin-repositories/admin-sessions.repository.js';
import { AdminsRepository } from './infrastructure/repositories/admin-repositories/admins.repository.js';
import { AdminStatisticsRepository } from './infrastructure/repositories/admin-repositories/admin-statistics.repository.js';
import { BanReasonsRepository } from './infrastructure/repositories/admin-repositories/ban-reasons.repository.js';
import { UsersResolver } from './api/resolvers/users.resolver.js';
import { PostsResolver } from './api/resolvers/posts.resolver.js';
import { UserLoadersService } from './application/loaders/user-loaders.service.js';
import { GetUserForGraphQLQueryHandler } from './application/query-handler/users/get-user-for-graphql.query-handler.js';
import { GetUsersForGraphQLQueryHandler } from './application/query-handler/users/get-users-for-graphql.query-handler.js';
import { GetUserPaymentsForGraphQLQueryHandler } from './application/query-handler/users/get-user-payments-for-graphql.query-handler.js';
import { GetPostsForGraphQLQueryHandler } from './application/query-handler/posts/get-posts-for-graphql.query-handler.js';
import { ModeratorPermissionsController } from './api/controllers/moderator-permissions.controller.js';
import { AdminsController } from './api/controllers/admins.controller.js';
import { AdminStatisticsController } from './api/controllers/admin-statistics.controller.js';
import { GetAdminsQueryHandler } from './application/query-handler/admins/get-admins.query-handler.js';
import { GetAdminStatisticsQueryHandler } from './application/query-handler/statistics/get-admin-statistics.query-handler.js';
import { GetBanReasonsQueryHandler } from './application/query-handler/users/get-ban-reasons.query-handler.js';
import { AddModeratorPermissionsUseCase } from './application/use-cases/add-moderator-permissions.usecase.js';
import { UpdateUserVerificationUseCase } from './application/use-cases/update-user-verification.usecase.js';
import { AdminPermissionsRepository } from './infrastructure/repositories/admin-repositories/admin-permissions.repository.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { PaymentsResolver } from './api/resolvers/payments.resolver.js';
import { GetAdminPaymentsQueryHandler } from './application/query-handler/payments/get-admin-payments.query-handler.js';

@Module({
  imports: [UserAccountsModule, PaymentsModule],
  controllers: [
    AdminAuthController,
    AdminPermissionsController,
    AdminUsersController,
    ModeratorPermissionsController,
    AdminsController,
    AdminStatisticsController,
  ],
  providers: [
    AddModeratorPermissionsUseCase,
    UpdateUserVerificationUseCase,
    AdminPermissionsRepository,
    AdminsRepository,
    AdminStatisticsRepository,
    BanReasonsRepository,
    AdminSessionsRepository,
    AdminAuthSessionService,
    AdminLoginUseCase,
    AdminRefreshTokenUseCase,
    AdminLogoutUseCase,
    AdminProfileQueryHandler,
    GetPermissionsQueryHandler,
    AdminGuard,
    AdminRefreshTokenGuard,
    PermissionsGuard,
    UsersResolver,
    PostsResolver,
    PaymentsResolver,
    UserLoadersService,
    GetUserForGraphQLQueryHandler,
    GetUsersForGraphQLQueryHandler,
    GetUserPaymentsForGraphQLQueryHandler,
    GetAdminPaymentsQueryHandler,
    GetPostsForGraphQLQueryHandler,
    GetAdminsQueryHandler,
    GetAdminStatisticsQueryHandler,
    GetBanReasonsQueryHandler,
  ],
})
export class AdminModule {}
