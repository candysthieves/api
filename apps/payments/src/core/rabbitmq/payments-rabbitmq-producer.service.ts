import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type {
  PaymentNotificationEvent,
  PaymentsToMainEvent,
} from '@libs/contracts';

@Injectable()
export class PaymentsRabbitMqProducerService {
  constructor(
    private readonly connection: AmqpConnection,
    private readonly config: ConfigService,
  ) {}

  async publishPaymentResult(event: PaymentsToMainEvent): Promise<void> {
    const isConnected = this.connection.connected;
    if (!isConnected) throw new Error('TRANSPORT_UNAVAILABLE');
    const options: NonNullable<Parameters<ChannelWrapper['publish']>[3]> = {
      persistent: true,
      messageId: event.eventId,
      type: event.type,
      timeout: 10_000,
    };
    await this.connection.publish(
      '',
      this.config.getOrThrow<string>('RABBITMQ_PAYMENTS_TO_MAIN_QUEUE'),
      event,
      options,
    );
  }

  async publishNotificationEvent(
    event: PaymentNotificationEvent,
  ): Promise<void> {
    const isConnected = this.connection.connected;
    if (!isConnected) throw new Error('TRANSPORT_UNAVAILABLE');
    const options: NonNullable<Parameters<ChannelWrapper['publish']>[3]> = {
      persistent: true,
      messageId: event.eventId,
      type: event.type,
      timeout: 10_000,
    };
    await this.connection.publish(
      '',
      this.config.getOrThrow<string>(
        'RABBITMQ_PAYMENTS_TO_NOTIFICATIONS_QUEUE',
      ),
      event,
      options,
    );
  }
}
