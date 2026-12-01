import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType('PostFile')
export class PostFileModel {
  @Field(() => String)
  fileId: string;

  @Field(() => String)
  url: string;

  @Field(() => Int)
  width: number;

  @Field(() => Int)
  height: number;
}
