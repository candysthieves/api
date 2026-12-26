import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PostsQueryRepository } from '../../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js';
import { PostsMapper } from '../../../../user-accounts/api/mappers/posts.mapper.js';
import { PostsPageModel } from '../../../api/models/posts-page.model.js';
import { PostSortBy } from '../../../api/models/post-sort.enum.js';
import { SortDirection } from '../../../api/models/user-sort.enum.js';

export class GetPostsForGraphQLQuery {
  constructor(
    public readonly page: number = 1,
    public readonly pageSize: number = 8,
    public readonly sortBy: PostSortBy = PostSortBy.CREATED_AT,
    public readonly sortDirection: SortDirection = SortDirection.DESC,
    public readonly searchByUsername?: string,
  ) {}
}

@QueryHandler(GetPostsForGraphQLQuery)
export class GetPostsForGraphQLQueryHandler implements IQueryHandler<
  GetPostsForGraphQLQuery,
  PostsPageModel
> {
  constructor(private readonly postsQueryRepository: PostsQueryRepository) {}

  async execute({
    page,
    pageSize,
    sortBy,
    sortDirection,
    searchByUsername,
  }: GetPostsForGraphQLQuery): Promise<PostsPageModel> {
    const { items, totalCount } =
      await this.postsQueryRepository.findManyForGraphQL(
        page,
        pageSize,
        sortBy,
        sortDirection,
        searchByUsername,
      );

    return {
      items: items.map((p) => PostsMapper.toGraphQLPostModel(p)),
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
      page,
      pageSize,
    };
  }
}
