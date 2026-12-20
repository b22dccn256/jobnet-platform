import { Module, forwardRef } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';

@Module({
  imports: [forwardRef(() => NotificationsModule)],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
