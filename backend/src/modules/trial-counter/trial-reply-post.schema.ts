import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** The post on X a pack's results are gathered under. No row: no button. */
@Schema({ collection: 'trial_reply_posts', versionKey: false })
export class TrialReplyPost {
  @Prop({ type: String, required: true, unique: true })
  packId!: string;

  /** The post's number, as text: it is longer than a JavaScript number holds. */
  @Prop({ type: String, required: true })
  postId!: string;
}

export const TrialReplyPostSchema =
  SchemaFactory.createForClass(TrialReplyPost);
