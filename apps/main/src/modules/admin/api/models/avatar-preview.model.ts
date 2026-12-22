import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType('AvatarPreview')
export class AvatarPreviewModel {
  @Field(() => String)
  fileId: string;

  @Field(() => String)
  url: string;

  @Field(() => Int)
  width: number;

  @Field(() => Int)
  height: number;
}
