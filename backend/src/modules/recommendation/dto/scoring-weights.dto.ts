import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { TOTAL_SCORE_BUDGET } from '../scoring-weights.util';

export class UpdateScoringWeightsDto {
  @ApiPropertyOptional({ description: 'Khôi phục về thang điểm mặc định 105đ', example: false })
  @IsOptional()
  @IsBoolean()
  reset?: boolean;

  @ApiPropertyOptional({ example: 35, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  skills?: number;

  @ApiPropertyOptional({ example: 25, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  experience?: number;

  @ApiPropertyOptional({ example: 10, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  level?: number;

  @ApiPropertyOptional({ example: 10, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  projects?: number;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  title?: number;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  salary?: number;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  location?: number;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  education?: number;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: TOTAL_SCORE_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(TOTAL_SCORE_BUDGET)
  profileQuality?: number;
}
