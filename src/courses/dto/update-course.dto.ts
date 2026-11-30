import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ example: 'NestJS desde cero' })
  title?: string;

  @IsOptional()
  @IsIn(['beginner', 'intermediate', 'advanced'])
  @ApiPropertyOptional({ enum: ['beginner', 'intermediate', 'advanced'] })
  level?: string;
}
