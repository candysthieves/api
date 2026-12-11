import { Global, Module } from '@nestjs/common';
import { HashAdapter } from './adapters/hash.adapter.js';
import { JwtAdapter } from './adapters/jwt.adapter.js';
import { JwtModule } from '@nestjs/jwt';
import { CookieAdapter } from './adapters/cookie.adapter.js';
import { AppConfig } from '../app.config.js';
import { EmailAdapter } from './adapters/email/email.adapter.js';
import { RecaptchaAdapter } from './adapters/recaptcha.adapter.js';
import { RabbitMqModule } from './rabbitmq/rabbitmq.module.js';
import { SseController } from './sse/sse.controller.js';
import { SseService } from './sse/sse.service.js';
import { PubSub } from 'graphql-subscriptions';
import { POSTS_PUB_SUB } from '../modules/admin/api/resolvers/posts.resolver.js';
import { PAYMENTS_PUB_SUB } from './events/admin-payments-events.constants.js';

//глобальный модуль для провайдеров и модулей необходимых во всех частях приложения (например LoggerService, CqrsModule, etc...)
@Global()
@Module({
  imports: [JwtModule.register({}), RabbitMqModule],
  controllers: [SseController],
  providers: [
    AppConfig,
    HashAdapter,
    JwtAdapter,
    CookieAdapter,
    EmailAdapter,
    RecaptchaAdapter,
    SseService,
    {
      provide: PAYMENTS_PUB_SUB,
      useValue: new PubSub(),
    },
    {
      provide: POSTS_PUB_SUB,
      useValue: new PubSub(),
    },
  ],
  exports: [
    AppConfig,
    JwtModule,
    HashAdapter,
    JwtAdapter,
    CookieAdapter,
    EmailAdapter,
    RecaptchaAdapter,
    SseService,
    PAYMENTS_PUB_SUB,
    POSTS_PUB_SUB,
  ],
})
export class CoreModule {}
