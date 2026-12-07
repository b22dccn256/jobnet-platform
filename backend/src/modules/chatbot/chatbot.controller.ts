import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { AuthUserPayload } from '../../common/interfaces/auth-user.interface';
import { ChatbotService } from './chatbot.service';
import { ChatRequestDto } from './dto/chatbot.dto';

// Phụ trách: Hà
@ApiTags('chatbot')
@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly service: ChatbotService) {}

  @Post('chat')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Trò chuyện với trợ lý AI tìm việc (Công khai cho mọi vai trò)' })
  chat(@Body() dto: ChatRequestDto, @CurrentUser() user: AuthUserPayload | null) {
    return this.service.chat(dto.message, dto.history, user?.userId, dto.lang);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy lịch sử hội thoại Chatbot AI của tài khoản đang đăng nhập' })
  history(@CurrentUser() user: AuthUserPayload) {
    return this.service.getHistory(user.userId);
  }

  @Delete('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Xóa lịch sử hội thoại Chatbot AI' })
  clearHistory(@CurrentUser() user: AuthUserPayload) {
    return this.service.clearHistory(user.userId);
  }
}
