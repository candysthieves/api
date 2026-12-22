import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType('Avatar')
export class AvatarModel {
  @Field(() => String)
  fileId: string;

  @Field(() => String)
  url: string;

  @Field(() => Int)
  width: number;

  @Field(() => Int)
  height: number;
}
