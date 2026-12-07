import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

export type NotificationType =
  | 'application_received'
  | 'application_status'
  | 'job_moderated'
  | 'system';

@Schema({ timestamps: true, collection: 'notifications' })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  user: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['application_received', 'application_status', 'job_moderated', 'system'],
    default: 'system',
  })
  type: NotificationType;

  @Prop({ required: true })
  title: string;

  @Prop()
  titleEn?: string;

  @Prop({ required: true })
  message: string;

  @Prop()
  messageEn?: string;

  @Prop()
  link?: string;

  @Prop({ default: false })
  isRead: boolean;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
