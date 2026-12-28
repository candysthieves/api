import { PostAuthorViewType } from '../view-types/posts/post-author-view.type.js';
import {
  AdminPostWithAuthor,
  PostAuthor,
  PostWithAuthor,
} from '../../../../core/types/post-with-author.type.js';
import { PostViewType } from '../view-types/posts/post-view.type.js';
import { PostByIdViewType } from '../view-types/posts/post-by-id-view.type.js';
import { PostWithAuthorViewType } from '../view-types/posts/post-with-author-view.type.js';
import { GetAllPostsViewType } from '../view-types/posts/get-posts-view.type.js';
import { GetUserPostsViewType } from '../view-types/posts/get-user-posts-view.type.js';
import { UserViewerStatus } from '../../../../core/enums/user-viewer-status.enum.js';
import {
  AdminPostModel,
  PostModel,
} from '../../../admin/api/models/post.model.js';

export class PostsMapper {
  static toCreatedPostView(postId: string): { postId: string } {
    return { postId };
  }

  static toAuthorView(author: PostAuthor): PostAuthorViewType {
    return {
      id: String(author.id),
      username: author.username,
      avatarPreviewUrl: author.avatarPreview ?? null,
    };
  }

  static toPostView(post: PostWithAuthor): PostViewType {
    return {
      id: post.id,
      description: post.description,
      images: post.images,
      preview: post.preview,
      createdAt: post.createdAt.toISOString(),
      willBeDeleted: post.willBeDeleted?.toISOString() || null,
      author: this.toAuthorView(post.user),
    };
  }

  static toPostByIdView(post: PostWithAuthor): PostByIdViewType {
    const postView: Partial<PostViewType> = this.toPostView(post);
    delete postView.willBeDeleted;

    return {
      ...(postView as Omit<PostViewType, 'willBeDeleted'>),
    };
  }

  static toPostWithAuthorView(post: PostWithAuthor): PostWithAuthorViewType {
    return this.toPostView(post);
  }

  static toAllPostsView(
    posts: PostWithAuthor[],
    nextCursor: string | null,
    hasNextPage: boolean,
  ): GetAllPostsViewType {
    return {
      items: posts.map((post) => this.toPostWithAuthorView(post)),
      nextCursor,
      hasNextPage,
    };
  }

  static toUserPostsView(
    posts: PostWithAuthor[],
    nextCursor: string | null,
    hasNextPage: boolean,
    viewerStatus: UserViewerStatus,
  ): GetUserPostsViewType {
    return {
      items: posts.map((post) => this.toPostView(post)),
      nextCursor,
      hasNextPage,
      viewerStatus,
    };
  }

  static toGraphQLPostModel(post: PostModel): PostModel {
    return {
      id: post.id,
      description: post.description,
      images: post.images,
      preview: post.preview,
      userId: post.userId,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  static toGraphQLAdminPostModel(post: AdminPostWithAuthor): AdminPostModel {
    return {
      ...this.toGraphQLPostModel(post),
      user: {
        userId: String(post.user.id),
        username: post.user.username,
        avatarPreviewUrl: post.user.avatarPreview ?? null,
        isBanned: post.user.isBanned,
      },
    };
  }
}
