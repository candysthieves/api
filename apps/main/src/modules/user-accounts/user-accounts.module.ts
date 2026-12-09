import { Module } from '@nestjs/common';
import { UserPaymentStatusController } from './api/controllers/user-payment-status.controller.js';
import { UsersResolver } from './api/resolvers/users.resolver.js';
import { UserLoadersService } from './application/loaders/user-loaders.service.js';
import { SetUserPersonalUseCase } from './application/use-cases/users-use-cases/set-user-personal.usecase.js';
import { CqrsModule } from '@nestjs/cqrs';
import { EventsModule } from '../../core/events/events.module.js';
import { AuthSessionService } from './application/services/auth-session.service.js';
import { PasswordRecoveryService } from './application/services/password-recovery.service.js';
import { PostDeletionSchedulerService } from './application/services/post-deletion-scheduler.service.js';
import { UnusedImagesCleanupSchedulerService } from './application/services/unused-images-cleanup-scheduler.service.js';
import { PostsService } from './application/services/posts.service.js';
import { UsersService } from './application/services/users.service.js';
import { InboxController } from '../../core/events/inbox/inbox.controller.js';
import { InboxService } from '../../core/events/inbox/inbox.service.js';
import { FindAllSessionsQueryHandler } from './application/query-handler/sessions/find-sessions-query-handler.js';
import { GetUsersCountQueryHandler } from './application/query-handler/users/get-users-count-query-handler.js';
import { GetUserForGraphQLQueryHandler } from './application/query-handler/users/get-user-for-graphql.query-handler.js';
import { GetUsersForGraphQLQueryHandler } from './application/query-handler/users/get-users-for-graphql.query-handler.js';
import { ConfirmEmailUseCase } from './application/use-cases/auth-use-cases/confirm-email.usecase.js';
import { GithubOAuthLoginUseCase } from './application/use-cases/auth-use-cases/github-oauth-login.usecase.js';
import { GoogleOAuthLoginUseCase } from './application/use-cases/auth-use-cases/google-oauth-login.usecase.js';
import { LoginUseCase } from './application/use-cases/auth-use-cases/login.usecase.js';
import { LogoutUseCase } from './application/use-cases/auth-use-cases/logout.usecase.js';
import { NewPasswordUseCase } from './application/use-cases/auth-use-cases/new-password.usecase.js';
import { OAuthLoginUseCase } from './application/use-cases/auth-use-cases/oauth-login.usecase.js';
import { PasswordRecoveryUseCase } from './application/use-cases/auth-use-cases/password-recovery.usecase.js';
import { RefreshTokenUseCase } from './application/use-cases/auth-use-cases/refresh-token,usecase.js';
import { RegistrationUseCase } from './application/use-cases/auth-use-cases/registration.usecase.js';
import { ResendEmailUseCase } from './application/use-cases/auth-use-cases/resend-email.usecase.js';
import { ValidatePasswordRecoveryCodeUseCase } from './application/use-cases/auth-use-cases/validate-password-recovery-code.usecase.js';
import { CreatePostUseCase } from './application/use-cases/posts-use-cases/create-post.use.case.js';
import { UpdatePostUseCase } from './application/use-cases/posts-use-cases/update-post.usecase.js';
import { HardDeletePostUseCase } from './application/use-cases/posts-use-cases/hard-delete-post.usecase.js';
import { RestorePostUseCase } from './application/use-cases/posts-use-cases/restore-post.usecase.js';
import { SoftDeletePostUseCase } from './application/use-cases/posts-use-cases/soft-delete-post.usecase.js';
import { DeactivateSessionUseCase } from './application/use-cases/sessions-use-cases/deactivate-session.usecase.js';
import { DeleteOtherSessionsUsecase } from './application/use-cases/sessions-use-cases/delete-other-sessions-usecase.js';
import { AuthController } from './api/controllers/auth.controller.js';
import { SuperAdminAuthController } from './api/controllers/super-admin-auth.controller.js';
import { SuperAdminUsersController } from './api/controllers/super-admin-users.controller.js';
import { AccessTokenGuard } from './api/guards/access-token.guard.js';
import { SuperAdminGuard } from './api/guards/super-admin.guard.js';
import { PermissionsGuard } from './api/guards/permissions.guard.js';
import { SuperAdminRefreshTokenGuard } from './api/guards/super-admin-refresh-token.guard.js';
import { OptionalAccessTokenGuard } from './api/guards/optional-access-token.guard.js';
import { PostController } from './api/controllers/post.controller.js';
import { SessionsController } from './api/controllers/sessions.controller.js';
import { UsersController } from './api/controllers/users.controller.js';
import { OAuthRepository } from './infrastructure/repositories/oauth-repositories/oauth.repository.js';
import { PostsRepository } from './infrastructure/repositories/post-repositories/posts.repository.js';
import { SessionsQueryRepository } from './infrastructure/repositories/session-repositories/sessions.query.repository.js';
import { SessionsRepository } from './infrastructure/repositories/session-repositories/sessions.repository.js';
import { UsersQueryRepository } from './infrastructure/repositories/user-repositories/users.query.repository.js';
import { UsersRepository } from './infrastructure/repositories/user-repositories/users.repository.js';
import { GithubStrategy } from './api/guards/oAuth/strategies/github.strategy.js';
import { GoogleStrategy } from './api/guards/oAuth/strategies/google.strategy.js';
import { GetUserProfileQueryHandler } from './application/query-handler/users/get-user-profile-query-handler.js';
import { PostsQueryRepository } from './infrastructure/repositories/post-repositories/posts.query.repository.js';
import { GetAllPostsQueryHandler } from './application/query-handler/posts/get-all-posts.query-handler.js';
import { FindPostsByUserIdAndCursorQueryHandler } from './application/query-handler/posts/find-posts-by-user-id-and-cursor.query-handler.js';
import { GetPostByIdQueryHandler } from './application/query-handler/posts/get-post-by-id.query-handler.js';
import { GetDeletedPostByIdQueryHandler } from './application/query-handler/posts/get-deleted-post-by-id.query-handler.js';
import { GetMyDeletedPostsQueryHandler } from './application/query-handler/posts/get-my-deleted-posts.query-handler.js';
import { UpdateMyProfileUseCase } from './application/use-cases/users-use-cases/update-my-profile.usecase.js';
import { GetAvatarQueryHandler } from './application/query-handler/users/get-avatar-query-handler.js';
import { DeleteMyAvatarUseCase } from './application/use-cases/users-use-cases/delete-my-avatar.usecase.js';
import { AvatarFileDeletionsRepository } from './infrastructure/repositories/user-repositories/avatar-file-deletions.repository.js';
import { AvatarFileDeletionSchedulerService } from './application/services/avatar-file-deletion-scheduler.service.js';
import { UpdateMyAvatarUseCase } from './application/use-cases/users-use-cases/update-my-avatar.usecase.js';
import { DeleteUserUseCase } from './application/use-cases/users-use-cases/delete-user.usecase.js';
import { DeleteAllUsersUseCase } from './application/use-cases/users-use-cases/delete-all-users.usecase.js';
import { LocationsController } from './api/controllers/locations.controller.js';
import { GetCitiesQueryHandler } from './application/query-handler/locations/get-cities.query-handler.js';
import { GetCountriesQueryHandler } from './application/query-handler/locations/get-countries.query-handler.js';
import { LocationsRepository } from './infrastructure/repositories/locations-repositories/locations.repository.js';
import { ProfileQueryHandler } from './application/query-handler/auth/profile.query-handler.js';
import { SuperAdminProfileQueryHandler } from './application/query-handler/auth/super-admin-profile.query-handler.js';
import { SuperAdminAuthSessionService } from './application/services/super-admin-auth-session.service.js';
import { SuperAdminLoginUseCase } from './application/use-cases/auth-use-cases/super-admin-login.usecase.js';
import { SuperAdminLogoutUseCase } from './application/use-cases/auth-use-cases/super-admin-logout.usecase.js';
import { SuperAdminRefreshTokenUseCase } from './application/use-cases/auth-use-cases/super-admin-refresh-token.usecase.js';
import { SuperAdminsRepository } from './infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import { SuperAdminSessionsRepository } from './infrastructure/repositories/super-admin-repositories/super-admin-sessions.repository.js';

@Module({
  imports: [CqrsModule, EventsModule],
  controllers: [
    UserPaymentStatusController,
    UsersController,
    AuthController,
    SuperAdminAuthController,
    SuperAdminUsersController,
    SessionsController,
    PostController,
    LocationsController,
  ],
  providers: [
    SetUserPersonalUseCase,
    RegistrationUseCase,
    UpdateMyProfileUseCase,
    UpdateMyAvatarUseCase,
    DeleteMyAvatarUseCase,
    DeleteUserUseCase,
    DeleteAllUsersUseCase,
    LoginUseCase,
    LogoutUseCase,
    RefreshTokenUseCase,
    DeleteOtherSessionsUsecase,
    DeactivateSessionUseCase,
    ConfirmEmailUseCase,
    ResendEmailUseCase,
    PasswordRecoveryUseCase,
    ValidatePasswordRecoveryCodeUseCase,
    NewPasswordUseCase,
    OAuthLoginUseCase,
    GoogleOAuthLoginUseCase,
    GithubOAuthLoginUseCase,
    CreatePostUseCase,
    HardDeletePostUseCase,
    RestorePostUseCase,
    SoftDeletePostUseCase,
    UpdatePostUseCase,
    FindAllSessionsQueryHandler,
    GetAvatarQueryHandler,
    ProfileQueryHandler,
    SuperAdminProfileQueryHandler,
    SuperAdminLoginUseCase,
    SuperAdminRefreshTokenUseCase,
    SuperAdminLogoutUseCase,
    SuperAdminsRepository,
    SuperAdminSessionsRepository,
    SuperAdminAuthSessionService,
    SuperAdminGuard,
    PermissionsGuard,
    SuperAdminRefreshTokenGuard,
    GetUsersCountQueryHandler,
    GetUserForGraphQLQueryHandler,
    GetUsersForGraphQLQueryHandler,
    GetUserProfileQueryHandler,
    FindPostsByUserIdAndCursorQueryHandler,
    GetPostByIdQueryHandler,
    GetDeletedPostByIdQueryHandler,
    GetMyDeletedPostsQueryHandler,

    UsersRepository,
    AvatarFileDeletionsRepository,
    SessionsRepository,
    OAuthRepository,
    PostsRepository,
    PostsQueryRepository,
    SessionsQueryRepository,
    UsersQueryRepository,
    AuthSessionService,
    PasswordRecoveryService,
    PostDeletionSchedulerService,
    AvatarFileDeletionSchedulerService,
    UnusedImagesCleanupSchedulerService,
    GetAllPostsQueryHandler,
    GoogleStrategy,
    GithubStrategy,
    AccessTokenGuard,

    OptionalAccessTokenGuard,
    LocationsRepository,
    GetCitiesQueryHandler,
    GetCountriesQueryHandler,
    InboxController,
    PostsService,
    UsersService,
    InboxService,
    UserLoadersService,
    UsersResolver,
  ],
})
export class UserAccountsModule {}
