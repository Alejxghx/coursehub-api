import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'NestJS desde cero' })
  title: string;

  @IsIn(['beginner', 'intermediate', 'advanced'])
  @ApiProperty({ enum: ['beginner', 'intermediate', 'advanced'] })
  level: string;
}
