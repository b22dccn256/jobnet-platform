import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';

export type RecruiterPremiumDocument = HydratedDocument<RecruiterPremium>;

@Schema({ timestamps: true, collection: 'recruiter_premium' })
export class RecruiterPremium {
  @Prop({ type: Types.ObjectId, ref: 'Company', required: true })
  company: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PremiumPackage', required: true })
  package: Types.ObjectId;

  @Prop()
  startAt: Date;

  @Prop()
  endAt: Date;

  @Prop()
  remainingPosts: number;

  /** Số lượt đăng tin chưa sử dụng đã bị tự động thu hồi khi gói hết hạn. */
  @Prop({ default: 0 })
  expiredUnusedPosts?: number;

  /** Thời điểm hệ thống quét và thu hồi lượt đăng còn dư của gói đã hết hạn. */
  @Prop()
  expiredAt?: Date;

  /** Số tiền (VND) chốt tại thời điểm tạo đơn, không đổi khi Admin sửa giá gói về sau. */
  @Prop()
  amount?: number;

  @Prop()
  paymentRef: string;

  @Prop({ enum: ['pending', 'success', 'failed'], default: 'pending' })
  paymentStatus: string;
}

export const RecruiterPremiumSchema = SchemaFactory.createForClass(RecruiterPremium);

RecruiterPremiumSchema.index({ company: 1, paymentStatus: 1, endAt: 1 });
RecruiterPremiumSchema.index({ company: 1, createdAt: -1 });
RecruiterPremiumSchema.index({ paymentStatus: 1, endAt: 1, remainingPosts: 1 });
RecruiterPremiumSchema.index({ paymentRef: 1 }, { unique: true, sparse: true });
