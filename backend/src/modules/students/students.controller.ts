import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Query,
  HttpCode,
  HttpStatus,
  Patch,
  UseInterceptors,
  UploadedFile,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiQuery,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import type { Response as ExpressResponse } from 'express';
import { StudentsService } from './students.service';
import {
  CreateStudentDto,
  UpdateStudentDto,
  StudentFilterDto,
  StudentResponseDto,
  PaginatedStudentsResponseDto,
  BulkCreateStudentDto,
  BulkDeactivateDto,
  StudentStatisticsDto,
} from './dto/student.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Students')
@Controller('students')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Create a new student (ADMIN/TEACHER only)' })
  @ApiResponse({
    status: 201,
    description: 'Student created',
    type: StudentResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({
    status: 409,
    description: 'Registration number already exists',
  })
  create(@Body() dto: CreateStudentDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.create(dto, user.schemaName);
  }

  @Post('bulk')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Bulk create students (ADMIN only)' })
  @ApiResponse({ status: 201, description: 'Bulk create completed' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  bulkCreate(@Body() dto: BulkCreateStudentDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.bulkCreate(dto.students, user.schemaName);
  }

  @Get()
  @Roles('ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  @ApiOperation({ summary: 'Get all students with filters and pagination' })
  @ApiResponse({
    status: 200,
    description: 'Students retrieved',
    type: PaginatedStudentsResponseDto,
  })
  findAll(@Query() filters: StudentFilterDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.findAll(user.schemaName, filters);
  }

  @Get('statistics')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Get student statistics (ADMIN/TEACHER only)' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved',
    type: StudentStatisticsDto,
  })
  getStatistics(@CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.getStatistics(user.schemaName);
  }

  @Get('without-parent')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({
    summary: 'Get students without parent assigned (ADMIN/TEACHER only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Students retrieved',
    type: [StudentResponseDto],
  })
  getStudentsWithoutParent(@CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.getStudentsWithoutParent(user.schemaName);
  }

  @Get('without-class')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({
    summary: 'Get students without class assigned (ADMIN/TEACHER only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Students retrieved',
    type: [StudentResponseDto],
  })
  getStudentsWithoutClass(@CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.getStudentsWithoutClass(user.schemaName);
  }

  @Get(':rollNumber')
  @Roles('ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  @ApiOperation({ summary: 'Get a specific student by roll number' })
  @ApiResponse({
    status: 200,
    description: 'Student found',
    type: StudentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Student not found' })
  findOne(@Param('rollNumber') rollNumber: string, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.findOne(rollNumber, user.schemaName);
  }

  @Put(':rollNumber')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Update student details (ADMIN/TEACHER only)' })
  @ApiResponse({
    status: 200,
    description: 'Student updated',
    type: StudentResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Student not found' })
  @ApiResponse({
    status: 409,
    description: 'Roll number or registration number already exists',
  })
  update(
    @Param('rollNumber') rollNumber: string,
    @Body() dto: UpdateStudentDto,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.update(rollNumber, dto, user.schemaName);
  }

  @Patch(':rollNumber/deactivate')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a student (soft delete) (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Student deactivated',
    type: StudentResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Student not found' })
  deactivate(
    @Param('rollNumber') rollNumber: string,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.deactivate(rollNumber, user.schemaName);
  }

  @Patch(':rollNumber/activate')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate a deactivated student (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Student activated',
    type: StudentResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Access denied' })
  activate(@Param('rollNumber') rollNumber: string, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.activate(rollNumber, user.schemaName);
  }

  @Post('bulk-deactivate')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk deactivate students (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'Students deactivated' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  bulkDeactivate(@Body() dto: BulkDeactivateDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.bulkDeactivate(
      dto.rollNumbers,
      user.schemaName,
    );
  }

  @Delete(':rollNumber')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Permanently delete a student (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'Student deleted' })
  @ApiResponse({ status: 403, description: 'Access denied - ADMIN only' })
  @ApiResponse({ status: 404, description: 'Student not found' })
  remove(@Param('rollNumber') rollNumber: string, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.remove(rollNumber, user.schemaName);
  }

  @Post('import')
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Import students from CSV or Excel file (ADMIN only)',
  })
  @ApiResponse({ status: 201, description: 'Students imported' })
  @ApiResponse({ status: 400, description: 'Invalid file format' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async importStudents(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.studentsService.importFromFile(file, user.schemaName);
  }

  @Get('export/excel')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Export students to Excel (ADMIN/TEACHER only)' })
  @ApiResponse({ status: 200, description: 'Excel file generated' })
  async exportToExcel(
    @Query() filters: StudentFilterDto,
    @CurrentUser() user: any,
    @Res() res: ExpressResponse,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }

    const buffer = await this.studentsService.exportToExcel(
      user.schemaName,
      filters,
    );

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="students-${Date.now()}.xlsx"`,
      'Content-Length': buffer.length,
    });

    res.send(buffer);
  }

  @Get('export/csv')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Export students to CSV (ADMIN/TEACHER only)' })
  @ApiResponse({ status: 200, description: 'CSV file generated' })
  async exportToCSV(
    @Query() filters: StudentFilterDto,
    @CurrentUser() user: any,
    @Res() res: ExpressResponse,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }

    const buffer = await this.studentsService.exportToCSV(
      user.schemaName,
      filters,
    );

    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="students-${Date.now()}.csv"`,
      'Content-Length': buffer.length,
    });

    res.send(buffer);
  }

  @Get('template/excel')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({
    summary: 'Download Excel import template (ADMIN/TEACHER only)',
  })
  @ApiResponse({ status: 200, description: 'Template downloaded' })
  async downloadExcelTemplate(@Res() res: ExpressResponse) {
    const buffer = await this.studentsService.downloadTemplate('xlsx');

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="students-template.xlsx"',
      'Content-Length': buffer.length,
    });

    res.send(buffer);
  }

  @Get('template/csv')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({
    summary: 'Download CSV import template (ADMIN/TEACHER only)',
  })
  @ApiResponse({ status: 200, description: 'Template downloaded' })
  async downloadCSVTemplate(@Res() res: ExpressResponse) {
    const buffer = await this.studentsService.downloadTemplate('csv');

    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="students-template.csv"',
      'Content-Length': buffer.length,
    });

    res.send(buffer);
  }
}
