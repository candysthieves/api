jest.mock('./inbox.repository.js', () => ({ InboxRepository: class {} }));
jest.mock('../outbox/outbox.service.js', () => ({ OutboxService: class {} }));
jest.mock(
  '../../modules/payments/application/services/payment-status.service.js',
  () => ({ PaymentStatusService: class {} }),
);
jest.mock(
  '../../modules/payments/infrastructure/repositories/payments/payments.repository.js',
  () => ({ PaymentsRepository: class {} }),
);

import { Logger } from '@nestjs/common';
import type { PaymentUserNameChangedEvent } from '@libs/contracts';
import { InboxService } from './inbox.service.js';

describe('InboxService username change', () => {
  const event: PaymentUserNameChangedEvent = {
    eventId: '3f578cce-d8b8-4b91-a801-a66eaff56a2a',
    consumer: 'PAYMENTS',
    type: 'payment.username.changed',
    data: { userId: '42', username: 'Ana' },
  };
  const record = {
    eventId: event.eventId,
    data: JSON.stringify(event),
    attempts: 0,
  };
  const refresh = {
    eventId: event.eventId,
    consumer: 'MAIN',
    type: 'admin.payments.changed',
    data: {},
  };
  const inbox = {
    findPending: jest.fn(),
    markProcessing: jest.fn(),
    markCompleted: jest.fn(),
    markFailed: jest.fn(),
  };
  const statuses = { process: jest.fn() };
  const payments = { syncUsername: jest.fn() };
  const outbox = { save: jest.fn() };
  type Dependencies = ConstructorParameters<typeof InboxService>;
  const service = new InboxService(
    inbox as unknown as Dependencies[0],
    statuses as unknown as Dependencies[1],
    payments as unknown as Dependencies[2],
    outbox as unknown as Dependencies[3],
  );

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    inbox.findPending.mockResolvedValue([record]);
  });

  afterEach(() => jest.restoreAllMocks());

  it('completes only after applying the username and persisting the refresh', async () => {
    const steps: string[] = [];
    payments.syncUsername.mockImplementation(async () => {
      await Promise.resolve();
      steps.push('username applied');
    });
    outbox.save.mockImplementation(async () => {
      await Promise.resolve();
      steps.push('refresh persisted');
    });
    inbox.markCompleted.mockImplementation(() => steps.push('completed'));

    await service.processPending();

    expect(payments.syncUsername).toHaveBeenCalledWith(event.data);
    expect(outbox.save).toHaveBeenCalledWith(refresh);
    expect(inbox.markCompleted).toHaveBeenCalledWith(event.eventId);
    expect(steps).toEqual([
      'username applied',
      'refresh persisted',
      'completed',
    ]);
    expect(statuses.process).not.toHaveBeenCalled();
  });

  it('leaves the event eligible for retry when updating payments fails', async () => {
    const failure = new Error('payments unavailable');
    payments.syncUsername.mockRejectedValueOnce(failure);

    await service.processPending();

    expect(inbox.markFailed).toHaveBeenCalledWith(event.eventId, 1, failure);
    expect(outbox.save).not.toHaveBeenCalled();
    expect(inbox.markCompleted).not.toHaveBeenCalled();
  });

  it('retries a failed refresh with the same event ID', async () => {
    const failure = new Error('outbox unavailable');
    outbox.save.mockRejectedValueOnce(failure);

    await service.processPending();
    expect(inbox.markFailed).toHaveBeenCalledWith(event.eventId, 1, failure);
    expect(inbox.markCompleted).not.toHaveBeenCalled();

    inbox.findPending.mockResolvedValue([{ ...record, attempts: 1 }]);
    await service.processPending();

    expect(inbox.markProcessing).toHaveBeenLastCalledWith(event.eventId, 2);
    expect(outbox.save.mock.calls).toEqual([[refresh], [refresh]]);
    expect(inbox.markCompleted).toHaveBeenCalledTimes(1);
  });
});
