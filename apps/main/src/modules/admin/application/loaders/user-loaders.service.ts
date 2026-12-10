import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { PostsQueryRepository } from '../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js';
import { PostsMapper } from '../../../user-accounts/api/mappers/posts.mapper.js';
import { PostModel } from '../../api/models/post.model.js';
import { PostSortBy } from '../../api/models/post-sort.enum.js';
import { SortDirection } from '../../api/models/user-sort.enum.js';
import { validatePagination } from '../helpers/validate-pagination.helper.js';

@Injectable({ scope: Scope.REQUEST })
export class UserLoadersService {
  constructor(private readonly postsQueryRepository: PostsQueryRepository) {}

  private readonly postLoaders = new Map<
    string,
    DataLoader<number, PostModel[]>
  >();

  loadPosts(
    userId: number,
    page: number,
    pageSize: number,
    sortBy: PostSortBy,
    sortDirection: SortDirection,
  ): Promise<PostModel[]> {
    validatePagination(page, pageSize);
    const key = JSON.stringify([page, pageSize, sortBy, sortDirection]);
    let loader = this.postLoaders.get(key);
    if (!loader) {
      loader = this.createPostsLoader(page, pageSize, sortBy, sortDirection);
      this.postLoaders.set(key, loader);
    }
    return loader.load(userId);
  }

  private createPostsLoader(
    page: number,
    pageSize: number,
    sortBy: PostSortBy,
    sortDirection: SortDirection,
  ): DataLoader<number, PostModel[]> {
    return new DataLoader<number, PostModel[]>(async (userIds: number[]) => {
      const posts = await this.postsQueryRepository.findPostPagesByUserIds(
        userIds,
        page,
        pageSize,
        sortBy,
        sortDirection,
      );

      const postsMap = new Map<number, PostModel[]>();
      for (const post of posts) {
        const userPosts = postsMap.get(post.userId) ?? [];
        userPosts.push(PostsMapper.toGraphQLPostModel(post));
        postsMap.set(post.userId, userPosts);
      }

      return userIds.map((userId) => postsMap.get(userId) ?? []);
    });
  }
}
