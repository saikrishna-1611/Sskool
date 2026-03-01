import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TeachersService } from './teachers.service';
import {
  CreateTeacherDto,
  UpdateTeacherDto,
  TeacherFilterDto,
  BulkCreateTeacherDto,
  BulkDeactivateTeacherDto,
  PaginatedTeachersResponseDto,
  TeacherResponseDto,
  TeacherStatisticsDto,
} from './dto/teacher.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantUser } from '../../middleware/tenant.middleware';

@ApiTags('Teachers')
@ApiBearerAuth()
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all teachers with filters and pagination' })
  @ApiResponse({
    status: 200,
    description: 'Teachers retrieved successfully',
    type: PaginatedTeachersResponseDto,
  })
  findAll(@Query() filters: TeacherFilterDto, @CurrentUser() user: TenantUser) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.findAll(filters, user.schemaName);
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get teacher statistics' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: TeacherStatisticsDto,
  })
  getStatistics(@CurrentUser() user: TenantUser) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.getStatistics(user.schemaName);
  }

  @Get('subject/:subject')
  @ApiOperation({ summary: 'Get teachers by subject' })
  @ApiResponse({
    status: 200,
    description: 'Teachers retrieved successfully',
    type: [TeacherResponseDto],
  })
  getTeachersBySubject(
    @Param('subject') subject: string,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.getTeachersBySubject(subject, user.schemaName);
  }

  @Get(':teacherId')
  @ApiOperation({ summary: 'Get teacher by ID' })
  @ApiResponse({
    status: 200,
    description: 'Teacher retrieved successfully',
    type: TeacherResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Teacher not found' })
  findOne(
    @Param('teacherId') teacherId: string,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.findOne(teacherId, user.schemaName);
  }

  @Get(':teacherId/subordinates')
  @ApiOperation({ summary: 'Get subordinates of a teacher' })
  @ApiResponse({
    status: 200,
    description: 'Subordinates retrieved successfully',
    type: [TeacherResponseDto],
  })
  getSubordinates(
    @Param('teacherId') teacherId: string,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.getSubordinates(teacherId, user.schemaName);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new teacher' })
  @ApiResponse({
    status: 201,
    description: 'Teacher created successfully',
    type: TeacherResponseDto,
  })
  @ApiResponse({ status: 409, description: 'Teacher ID already exists' })
  create(@Body() dto: CreateTeacherDto, @CurrentUser() user: TenantUser) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.create(dto, user.schemaName);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Bulk create teachers' })
  @ApiResponse({
    status: 201,
    description: 'Teachers created successfully',
  })
  bulkCreate(
    @Body() dto: BulkCreateTeacherDto,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.bulkCreate(dto, user.schemaName);
  }

  @Put(':teacherId')
  @ApiOperation({ summary: 'Update a teacher' })
  @ApiResponse({
    status: 200,
    description: 'Teacher updated successfully',
    type: TeacherResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Teacher not found' })
  update(
    @Param('teacherId') teacherId: string,
    @Body() dto: UpdateTeacherDto,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.update(teacherId, dto, user.schemaName);
  }

  @Patch(':teacherId/activate')
  @ApiOperation({ summary: 'Activate a teacher' })
  @ApiResponse({
    status: 200,
    description: 'Teacher activated successfully',
    type: TeacherResponseDto,
  })
  activate(
    @Param('teacherId') teacherId: string,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.activate(teacherId, user.schemaName);
  }

  @Delete(':teacherId')
  @ApiOperation({ summary: 'Deactivate a teacher (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Teacher deactivated successfully',
    type: TeacherResponseDto,
  })
  remove(
    @Param('teacherId') teacherId: string,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.remove(teacherId, user.schemaName);
  }

  @Post('bulk/deactivate')
  @ApiOperation({ summary: 'Bulk deactivate teachers' })
  @ApiResponse({
    status: 200,
    description: 'Teachers deactivated successfully',
  })
  bulkDeactivate(
    @Body() dto: BulkDeactivateTeacherDto,
    @CurrentUser() user: TenantUser,
  ) {
    if (!user.schemaName) throw new Error('Schema name not found');
    return this.teachersService.bulkDeactivate(dto, user.schemaName);
  }
}
