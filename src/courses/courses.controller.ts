import { CourseResponseDto, CoursePageDto, ApiErrorDto } from './dto/course-response.dto.js';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CoursesService } from './courses.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/jwt-payload.type.js';
import { UserRole } from '../users/user-role.enum.js';
import { UpdateCourseUseCase } from './application/update-course.use-case.js';

@ApiTags('courses')
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly updateCourse: UpdateCourseUseCase,
  ) {}

  @ApiOperation({ summary: 'Listar cursos con items y meta de paginación' })
  @ApiResponse({ status: 200, type: CoursePageDto, description: 'Objeto con items y meta total page limit totalPages' })
  @ApiResponse({ status: 400, type: ApiErrorDto, description: 'Consulta inválida' })
  @Get()
  findAll(@Query() query: CoursesQueryDto) {
    return this.coursesService.findAll(query);
  }

  @ApiResponse({ status: 200, type: CourseResponseDto, description: 'Curso encontrado' })
  @ApiResponse({ status: 404, type: ApiErrorDto, description: 'Curso inexistente' })
  @ApiResponse({ status: 400, type: ApiErrorDto, description: 'Identificador inválido' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @ApiOperation({ summary: 'Crear curso como teacher o admin' })
  @ApiResponse({ status: 201, type: CourseResponseDto, description: 'Curso creado con propietario tomado del JWT' })
  @Post()
  @ApiBearerAuth()
  @ApiResponse({ status: 400, type: ApiErrorDto, description: 'Entrada inválida' })
  @ApiResponse({ status: 401, type: ApiErrorDto, description: 'JWT ausente o inválido' })
  @ApiResponse({ status: 403, type: ApiErrorDto, description: 'Rol o propiedad insuficiente' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  create(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.coursesService.create(createCourseDto, actor);
  }

  @ApiOperation({ summary: 'Actualizar como admin o docente propietario' })
  @ApiResponse({ status: 200, type: CourseResponseDto, description: 'Curso actualizado' })
  @ApiResponse({ status: 404, type: ApiErrorDto, description: 'Curso inexistente' })
  @Patch(':id')
  @ApiBearerAuth()
  @ApiResponse({ status: 400, type: ApiErrorDto, description: 'Entrada inválida' })
  @ApiResponse({ status: 401, type: ApiErrorDto, description: 'JWT ausente o inválido' })
  @ApiResponse({ status: 403, type: ApiErrorDto, description: 'Rol o propiedad insuficiente' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCourseDto: UpdateCourseDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.updateCourse.execute(id, updateCourseDto, actor);
  }

  @ApiOperation({ summary: 'Eliminar solo como admin' })
  @ApiResponse({ status: 200, type: CourseResponseDto, description: 'Curso eliminado' })
  @ApiResponse({ status: 404, type: ApiErrorDto, description: 'Curso inexistente' })
  @ApiResponse({ status: 409, type: ApiErrorDto, description: 'Curso con matrículas pendientes' })
  @Delete(':id')
  @ApiBearerAuth()
  @ApiResponse({ status: 400, type: ApiErrorDto, description: 'Entrada inválida' })
  @ApiResponse({ status: 401, type: ApiErrorDto, description: 'JWT ausente o inválido' })
  @ApiResponse({ status: 403, type: ApiErrorDto, description: 'Rol o propiedad insuficiente' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.coursesService.remove(id, actor);
  }
}
