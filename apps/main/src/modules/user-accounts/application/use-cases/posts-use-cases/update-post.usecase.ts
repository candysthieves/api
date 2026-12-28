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

export class UpdatePostCommand {
  constructor(
    public readonly postId: string,
    public readonly userId: number | undefined,
    public readonly description: string,
    public readonly isAdmin = false,
  ) {}
}

@CommandHandler(UpdatePostCommand)
export class UpdatePostUseCase implements ICommandHandler<UpdatePostCommand> {
  constructor(
    private readonly postsRepository: PostsRepository,
    @Optional() @Inject(POSTS_PUB_SUB) private readonly pubSub?: PubSub,
  ) {}

  async execute(command: UpdatePostCommand): Promise<void> {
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
        'You do not have permission to update this post',
      );
    }

    await this.postsRepository.updateDescription(post.id, command.description);
    await this.pubSub?.publish(POSTS_CHANGED_EVENT, {});
  }
}
