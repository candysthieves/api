import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ConfigService } from '@nestjs/config';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ImageInputEvent } from '../../../../../libs/contracts/index.js';
import type { AvatarImageInputEvent } from '../../../../../libs/contracts/index.js';
import { Injectable } from '@nestjs/common';
import { firstValueFrom, from, timeout } from 'rxjs';
import type {
  MainToPaymentsEvent,
  PaymentUserNameChangedEvent,
  PaymentWebhookEvent,
} from '@libs/contracts';

@Injectable()
export class MainRabbitMqProducerService {
  constructor(
    private readonly amqpConnection: AmqpConnection,
    private readonly configService: ConfigService,
  ) {}

  publishPaymentWebhook(event: PaymentWebhookEvent): Promise<void> {
    return this.publishPaymentsEvent(event);
  }

  publishPaymentUsernameChanged(
    event: PaymentUserNameChangedEvent,
  ): Promise<void> {
    return this.publishPaymentsEvent(event);
  }

  private async publishPaymentsEvent(
    event: MainToPaymentsEvent,
  ): Promise<void> {
    const isConnected = this.amqpConnection.connected;
    if (!isConnected) throw new Error('TRANSPORT_UNAVAILABLE');
    const options: NonNullable<Parameters<ChannelWrapper['publish']>[3]> = {
      persistent: true,
      messageId: event.eventId,
      type: event.type,
      timeout: 10_000,
    };
    await this.amqpConnection.publish(
      '',
      this.configService.getOrThrow<string>('RABBITMQ_MAIN_TO_PAYMENTS_QUEUE'),
      event,
      options,
    );
  }

  async checkConnection(): Promise<boolean> {
    const isConnected = this.amqpConnection.connected;
    if (!isConnected) return false;
    const channel = this.amqpConnection.managedConnection.createChannel();
    try {
      await firstValueFrom(
        from(
          (async () => {
            await channel.waitForConnect();
            await channel.checkQueue(
              `${this.configService.getOrThrow<string>('RABBITMQ_FILES_TO_MAIN_QUEUE')}.post-images.results`,
            );
          })(),
        ).pipe(timeout(10_000)),
      );
      return true;
    } catch {
      return false;
    } finally {
      await channel.close().catch(() => undefined);
    }
  }

  async publishImage(event: ImageInputEvent): Promise<void> {
    const isConnected = this.amqpConnection.connected;
    if (!isConnected) throw new Error('TRANSPORT_UNAVAILABLE');
    const options: NonNullable<Parameters<ChannelWrapper['publish']>[3]> = {
      persistent: true,
      timeout: 10_000,
      messageId: event.eventId,
      contentType: event.mimeType,
      type: 'post.image.process',
      headers: {
        postId: event.postId,
        index: event.index,
        originalName: event.originalName,
        size: event.size,
      },
    };
    await this.amqpConnection.publish(
      '',
      `${this.configService.getOrThrow<string>('RABBITMQ_MAIN_TO_FILES_QUEUE')}.post-images`,
      event.body,
      options,
    );
  }

  async publishAvatarImage(event: AvatarImageInputEvent): Promise<void> {
    const isConnected = this.amqpConnection.connected;
    if (!isConnected) throw new Error('TRANSPORT_UNAVAILABLE');
    await this.amqpConnection.publish(
      '',
      `${this.configService.getOrThrow<string>('RABBITMQ_MAIN_TO_FILES_QUEUE')}.avatar-images`,
      event.body,
      {
        persistent: true,
        messageId: event.eventId,
        contentType: event.mimeType,
        type: 'avatar.image.process',
        headers: {
          userId: event.userId,
          originalName: event.originalName,
          size: event.size,
        },
      },
    );
  }
}
