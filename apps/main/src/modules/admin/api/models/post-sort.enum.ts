import { registerEnumType } from '@nestjs/graphql';

export enum PostSortBy {
  DESCRIPTION = 'description',
  USER_ID = 'userId',
  CREATED_AT = 'createdAt',
}

registerEnumType(PostSortBy, {
  name: 'PostSortBy',
  description: 'Field to sort posts by',
});
