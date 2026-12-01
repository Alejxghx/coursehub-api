import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
const COURSE_SORT_FIELDS = ['id', 'title', 'level'] as const;

export class CoursesQueryDto {
  @IsOptional()
  @IsIn(COURSE_LEVELS)
  @ApiPropertyOptional({ enum: COURSE_LEVELS })
  level?: (typeof COURSE_LEVELS)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 50, default: 10 })
  limit = 10;

  @IsOptional()
  @IsIn(COURSE_SORT_FIELDS)
  @ApiPropertyOptional({ enum: COURSE_SORT_FIELDS, default: 'id' })
  sortBy: (typeof COURSE_SORT_FIELDS)[number] = 'id';

  @IsOptional()
  @Transform(({ value }) => String(value).toUpperCase())
  @IsIn(['ASC', 'DESC'])
  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'ASC', description: 'También acepta minúsculas y convierte a mayúsculas' })
  order: 'ASC' | 'DESC' = 'ASC';
}
