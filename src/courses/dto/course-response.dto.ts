import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CourseResponseDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;
  @ApiProperty({ example: 'NestJS' })
  title: string;
  @ApiProperty({ enum: ['beginner', 'intermediate', 'advanced'] })
  level: string;
  @ApiProperty({ type: 'integer', nullable: true, example: 4 })
  createdByUserId: number | null;
}

export class CoursePageMetaDto {
  @ApiProperty({ type: 'integer', example: 1 }) total: number;
  @ApiProperty({ type: 'integer', example: 1 }) page: number;
  @ApiProperty({ type: 'integer', example: 10 }) limit: number;
  @ApiProperty({ type: 'integer', example: 1 }) totalPages: number;
}

export class CoursePageDto {
  @ApiProperty({ type: [CourseResponseDto] }) items: CourseResponseDto[];
  @ApiProperty({ type: CoursePageMetaDto }) meta: CoursePageMetaDto;
}

export class ApiErrorDto {
  @ApiProperty({ type: 'integer', example: 403 }) statusCode: number;
  @ApiProperty({ oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] })
  message: string | string[];
  @ApiPropertyOptional({ example: 'Forbidden' }) error?: string;
  @ApiProperty({ example: '/v1/courses/1' }) path: string;
  @ApiProperty({ format: 'date-time' }) timestamp: string;
  @ApiProperty({ type: 'string', nullable: true }) requestId: string | null;
}
