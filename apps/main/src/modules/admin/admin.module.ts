import { Module } from '@nestjs/common';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { SuperAdminAuthController } from './api/controllers/admin-auth.controller.js';
import { SuperAdminUsersController } from './api/controllers/admin-users.controller.js';
import { PermissionsGuard } from './api/guards/permissions.guard.js';
import { SuperAdminRefreshTokenGuard } from './api/guards/admin-refresh-token.guard.js';
import { SuperAdminGuard } from './api/guards/admin.guard.js';
import { SuperAdminProfileQueryHandler } from './application/query-handler/auth/admin-profile.query-handler.js';
import { SuperAdminAuthSessionService } from './application/services/admin-auth-session.service.js';
import { SuperAdminLoginUseCase } from './application/use-cases/auth-use-cases/admin-login.usecase.js';
import { SuperAdminLogoutUseCase } from './application/use-cases/auth-use-cases/admin-logout.usecase.js';
import { SuperAdminRefreshTokenUseCase } from './application/use-cases/auth-use-cases/admin-refresh-token.usecase.js';
import { SuperAdminSessionsRepository } from './infrastructure/repositories/admin-repositories/admin-sessions.repository.js';
import { SuperAdminsRepository } from './infrastructure/repositories/admin-repositories/admins.repository.js';
import { UsersResolver } from './api/resolvers/users.resolver.js';
import { UserLoadersService } from './application/loaders/user-loaders.service.js';
import { GetUserForGraphQLQueryHandler } from './application/query-handler/users/get-user-for-graphql.query-handler.js';
import { GetUsersForGraphQLQueryHandler } from './application/query-handler/users/get-users-for-graphql.query-handler.js';

@Module({
  imports: [UserAccountsModule],
  controllers: [SuperAdminAuthController, SuperAdminUsersController],
  providers: [
    SuperAdminsRepository,
    SuperAdminSessionsRepository,
    SuperAdminAuthSessionService,
    SuperAdminLoginUseCase,
    SuperAdminRefreshTokenUseCase,
    SuperAdminLogoutUseCase,
    SuperAdminProfileQueryHandler,
    SuperAdminGuard,
    SuperAdminRefreshTokenGuard,
    PermissionsGuard,
    UsersResolver,
    UserLoadersService,
    GetUserForGraphQLQueryHandler,
    GetUsersForGraphQLQueryHandler,
  ],
})
export class AdminModule {}
