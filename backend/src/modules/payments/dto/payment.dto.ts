import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString } from 'class-validator';

export class CreateVnpayUrlDto {
  @ApiProperty({ description: 'ID gói dịch vụ cần thanh toán' })
  @IsMongoId()
  packageId: string;

  @ApiPropertyOptional({ description: 'Mã phương thức/ngân hàng VNPay (VNBANK, INTCARD, VNPAYQR, NCB...)' })
  @IsOptional()
  @IsString()
  bankCode?: string;
}
