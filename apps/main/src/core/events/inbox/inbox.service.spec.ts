jest.mock('../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../event-store.service.js', () => ({ EventStoreService: class {} }));
jest.mock(
  '../../../modules/user-accounts/application/services/posts.service.js',
  () => ({ PostsService: class {} }),
);
jest.mock(
  '../../../modules/user-accounts/infrastructure/repositories/user-repositories/users.repository.js',
  () => ({ UsersRepository: class {} }),
);

import { InboxService } from './inbox.service.js';
import { PubSub } from 'graphql-subscriptions';
import { SseService } from '../../sse/sse.service.js';
import { UsersService } from '../../../modules/user-accounts/application/services/users.service.js';
import type { InboxEvent } from '../../../generated/prisma/client.js';
import { PAYMENTS_CHANGED_EVENT } from '../admin-payments-events.constants.js';
import { POSTS_CHANGED_EVENT } from '../admin-posts-events.constants.js';

describe('InboxService payment completion', () => {
  const paymentId = 'fb79ce65-2c9e-401d-9554-0328ed13d155';
  const repository = { update: jest.fn() };
  const posts = { updateImage: jest.fn() };
  let event: Partial<InboxEvent>;
  let inbox: InboxService;
  let sse: SseService;
  let publishAdminPayments: jest.SpyInstance<Promise<void>, [string, unknown]>;
  let publishAdminPosts: jest.SpyInstance<Promise<void>, [string, unknown]>;

  beforeEach(() => {
    jest.resetAllMocks();
    event = {
      eventId: paymentId,
      type: 'payment.completed',
      data: { userId: '42', paymentStatus: 'completed' },
    };
    sse = new SseService();
    const users = new UsersService(
      repository as unknown as ConstructorParameters<typeof UsersService>[0],
    );
    const events = {
      run: (_table: string, handle: (event: InboxEvent) => Promise<void>) =>
        handle(event as InboxEvent),
    };
    const paymentsPubSub = new PubSub();
    publishAdminPayments = jest.spyOn(paymentsPubSub, 'publish');
    const postsPubSub = new PubSub();
    publishAdminPosts = jest.spyOn(postsPubSub, 'publish');
    inbox = new InboxService(
      {} as ConstructorParameters<typeof InboxService>[0],
      sse,
      events as unknown as ConstructorParameters<typeof InboxService>[2],
      posts as unknown as ConstructorParameters<typeof InboxService>[3],
      users,
      paymentsPubSub,
      postsPubSub,
    );
  });

  it('persists Business before emitting the exact requested SSE payload', async () => {
    let status = 'Personal';
    repository.update.mockImplementation(
      (_id: number, data: { paymentStatus: string }) => {
        status = data.paymentStatus;
        return Promise.resolve();
      },
    );
    const received: unknown[] = [];
    const subscription = sse.getEvents().subscribe((value) => {
      expect(status).toBe('Business');
      received.push(value);
    });
    await inbox.processPending();
    expect(repository.update).toHaveBeenCalledWith(42, {
      paymentStatus: 'Business',
    });
    expect(received).toEqual([
      {
        type: 'payment-processed',
        data: { userId: '42', paymentStatus: 'completed' },
      },
    ]);
    expect(publishAdminPayments).not.toHaveBeenCalled();
    subscription.unsubscribe();
  });

  it('emits cancellation without changing the user account status', async () => {
    event = {
      type: 'payment.canceled',
      data: { userId: '42', paymentStatus: 'canceled' },
    };
    const received: unknown[] = [];
    const subscription = sse
      .getEvents()
      .subscribe((value) => received.push(value));
    await inbox.processPending();
    expect(received).toEqual([
      {
        type: 'payment-processed',
        data: { userId: '42', paymentStatus: 'canceled' },
      },
    ]);
    expect(repository.update).not.toHaveBeenCalled();
    expect(publishAdminPayments).not.toHaveBeenCalled();
    subscription.unsubscribe();
  });

  it('refreshes the admin payments page only on its dedicated event', async () => {
    event = { type: 'admin.payments.changed', data: {} };

    await inbox.processPending();

    expect(publishAdminPayments).toHaveBeenCalledWith(
      PAYMENTS_CHANGED_EVENT,
      {},
    );
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('does not emit success if updating the user fails', async () => {
    repository.update.mockRejectedValueOnce(new Error('database unavailable'));
    const received: unknown[] = [];
    const subscription = sse
      .getEvents()
      .subscribe((value) => received.push(value));
    await expect(inbox.processPending()).rejects.toThrow(
      'database unavailable',
    );
    expect(received).toEqual([]);
    subscription.unsubscribe();
  });

  it('still applies existing post image events', async () => {
    event = {
      type: 'post.image.updated',
      data: { postId: 'post', index: 0, image: {}, preview: {} },
    };
    posts.updateImage.mockResolvedValueOnce(true);
    const received: unknown[] = [];
    const subscription = sse
      .getEvents()
      .subscribe((value) => received.push(value));
    await inbox.processPending();
    expect(received).toEqual([
      { type: 'post-media-updated', data: { postId: 'post' } },
    ]);
    expect(publishAdminPosts).toHaveBeenCalledWith(POSTS_CHANGED_EVENT, {});
    expect(repository.update).not.toHaveBeenCalled();
    subscription.unsubscribe();
  });

  it('does not notify admin posts subscription until all post images are ready', async () => {
    event = {
      type: 'post.image.updated',
      data: { postId: 'post', index: 0, image: {}, preview: {} },
    };
    posts.updateImage.mockResolvedValueOnce(false);
    const received: unknown[] = [];
    const subscription = sse
      .getEvents()
      .subscribe((value) => received.push(value));
    await inbox.processPending();
    expect(received).toEqual([]);
    expect(publishAdminPosts).not.toHaveBeenCalled();
    subscription.unsubscribe();
  });
});
