import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, Optional } from '@nestjs/common';
import { PubSub } from 'graphql-subscriptions';
import {
  POSTS_CHANGED_EVENT,
  POSTS_PUB_SUB,
} from '../../../../../core/events/admin-posts-events.constants.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { PostsRepository } from '../../../infrastructure/repositories/post-repositories/posts.repository.js';

export class HardDeletePostCommand {
  constructor(
    public readonly postId: string,
    public readonly userId?: number,
    public readonly isAdmin = false,
  ) {}
}

@CommandHandler(HardDeletePostCommand)
export class HardDeletePostUseCase implements ICommandHandler<HardDeletePostCommand> {
  constructor(
    private readonly postsRepository: PostsRepository,
    @Optional() @Inject(POSTS_PUB_SUB) private readonly pubSub?: PubSub,
  ) {}

  async execute(command: HardDeletePostCommand): Promise<void> {
    const post = await this.postsRepository.findById(command.postId);

    if (!post) {
      DomainExceptions.notFound(
        ErrorStatus.POST_NOT_FOUND,
        'postId',
        'Post not found',
      );
    }

    if (!command.isAdmin && post.userId !== command.userId) {
      DomainExceptions.forbidden(
        ErrorStatus.POST_ACCESS_FORBIDDEN,
        'postId',
        'You do not have permission to delete this post',
      );
    }

    await this.postsRepository.markForDeletion(post.id, new Date());
    await this.pubSub?.publish(POSTS_CHANGED_EVENT, {});
  }
}
