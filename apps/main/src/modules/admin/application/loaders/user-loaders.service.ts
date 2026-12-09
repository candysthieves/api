import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { PostsQueryRepository } from '../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js';
import { PostsMapper } from '../../../user-accounts/api/mappers/posts.mapper.js';
import { PostModel } from '../../api/models/post.model.js';

@Injectable({ scope: Scope.REQUEST })
export class UserLoadersService {
  constructor(private readonly postsQueryRepository: PostsQueryRepository) {}

  public readonly postsByUserIdLoader = new DataLoader<number, PostModel[]>(
    async (userIds: readonly number[]) => {
      const posts = await this.postsQueryRepository.findPostsByUserIds(userIds);

      const postsMap = new Map<number, PostModel[]>();
      for (const post of posts) {
        const userPosts = postsMap.get(post.userId) ?? [];
        userPosts.push(PostsMapper.toGraphQLPostModel(post));
        postsMap.set(post.userId, userPosts);
      }

      return userIds.map((userId) => postsMap.get(userId) ?? []);
    },
  );
}
