import { registerEnumType } from '@nestjs/graphql';

export enum UserSortBy {
  EMAIL = 'email',
  CREATED_AT = 'createdAt',
  USERNAME = 'username',
}

export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc',
}

registerEnumType(UserSortBy, {
  name: 'UserSortBy',
  description: 'Field to sort users by',
});

registerEnumType(SortDirection, {
  name: 'SortDirection',
  description: 'Sort direction',
});
