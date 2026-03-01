import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ClassesService } from './classes.service';
import {
  CreateClassDto,
  UpdateClassDto,
  ClassFilterDto,
  ClassResponseDto,
  PaginatedClassesResponseDto,
  ClassStatisticsDto,
} from './dto/class.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Classes')
@Controller('classes')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create a new class (ADMIN only)' })
  @ApiResponse({
    status: 201,
    description: 'Class created',
    type: ClassResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 409, description: 'Class ID already exists' })
  create(@Body() dto: CreateClassDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.create(dto, user.schemaName);
  }

  @Get()
  @Roles('ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  @ApiOperation({ summary: 'Get all classes with filters and pagination' })
  @ApiResponse({
    status: 200,
    description: 'Classes retrieved',
    type: PaginatedClassesResponseDto,
  })
  findAll(@Query() filters: ClassFilterDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.findAll(user.schemaName, filters);
  }

  @Get('statistics')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Get class statistics (ADMIN/TEACHER only)' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved',
    type: ClassStatisticsDto,
  })
  getStatistics(@CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.getStatistics(user.schemaName);
  }

  @Get(':classId')
  @Roles('ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  @ApiOperation({ summary: 'Get a specific class by ID' })
  @ApiResponse({
    status: 200,
    description: 'Class found',
    type: ClassResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Class not found' })
  findOne(@Param('classId') classId: string, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.findOne(classId, user.schemaName);
  }

  @Get(':classId/students')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Get class with all students (ADMIN/TEACHER only)' })
  @ApiResponse({ status: 200, description: 'Class with students retrieved' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  getClassWithStudents(
    @Param('classId') classId: string,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.getClassWithStudents(classId, user.schemaName);
  }

  @Put(':classId')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update class details (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Class updated',
    type: ClassResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  @ApiResponse({ status: 409, description: 'Class ID already exists' })
  update(
    @Param('classId') classId: string,
    @Body() dto: UpdateClassDto,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.update(classId, dto, user.schemaName);
  }

  @Delete(':classId')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a class (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'Class deleted' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  @ApiResponse({
    status: 409,
    description: 'Cannot delete class with students',
  })
  remove(@Param('classId') classId: string, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.classesService.remove(classId, user.schemaName);
  }
}
