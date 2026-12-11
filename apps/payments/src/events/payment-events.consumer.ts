import { Injectable, Logger } from '@nestjs/common';
import { Nack, RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import type { MainToPaymentsEvent } from '@libs/contracts';
import { InboxService } from './inbox/inbox.service.js';

@Injectable()
export class PaymentEventsConsumer {
  private readonly logger = new Logger(PaymentEventsConsumer.name);

  constructor(private readonly inboxService: InboxService) {}

  @RabbitSubscribe({ name: 'paymentStatusRequests' })
  async accept(event: MainToPaymentsEvent): Promise<void | Nack> {
    this.logger.log(
      `Received payment event: eventId=${event?.eventId}, type=${event?.type}`,
    );
    try {
      await this.inboxService.accept(event);
    } catch (error) {
      this.logger.error(
        `Failed to save event to inbox: eventId=${event?.eventId}`,
        error instanceof Error ? error.stack : error,
      );
      return new Nack(true);
    }
  }
}
