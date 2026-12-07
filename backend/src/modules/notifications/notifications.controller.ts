import { Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthUserPayload } from '../../common/interfaces/auth-user.interface';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Danh sách thông báo của tài khoản đang đăng nhập' })
  getMyNotifications(@CurrentUser() user: AuthUserPayload, @Query('limit') limit?: string) {
    return this.service.getMyNotifications(user.userId, Number(limit) || 20);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Đánh dấu tất cả thông báo đã đọc' })
  markAllAsRead(@CurrentUser() user: AuthUserPayload) {
    return this.service.markAllAsRead(user.userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Đánh dấu một thông báo đã đọc' })
  markAsRead(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.service.markAsRead(user.userId, id);
  }

  @Post('digest')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'Kích hoạt gửi email tổng hợp việc làm mới thủ công (Admin)' })
  @ApiQuery({ name: 'hours', required: false, example: 24 })
  triggerDigest(@Query('hours') hours?: string) {
    const parsedHours = Math.max(1, Math.min(720, Number(hours) || 24));
    return this.service.sendNewJobsDigest(parsedHours);
  }
}
