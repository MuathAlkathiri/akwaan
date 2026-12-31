import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({
  collection: 'live_session_viewer_links',
  timestamps: false,
  versionKey: false,
})
export class LiveSessionViewerLinkDocument {
  @Prop({ required: true, unique: true })
  linkId!: string;

  @Prop({ required: true })
  sessionId!: string;

  @Prop({ required: true, unique: true })
  token!: string;

  @Prop({ required: true })
  enabled!: boolean;

  @Prop({ required: true })
  createdAt!: Date;
}

export const LiveSessionViewerLinkSchema = SchemaFactory.createForClass(
  LiveSessionViewerLinkDocument,
);
LiveSessionViewerLinkSchema.index(
  { sessionId: 1 },
  {
    unique: true,
    partialFilterExpression: { enabled: true },
    name: 'one_enabled_viewer_link_per_session',
  },
);
