import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Patch,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { StudentClassMappingService } from './student-class-mapping.service';
import {
  CreateStudentClassMappingDto,
  BulkAssignStudentsDto,
  TransferStudentDto,
  StudentClassMappingResponseDto,
} from './dto/student-class-mapping.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Student Class Mapping')
@Controller('student-class-mapping')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class StudentClassMappingController {
  constructor(private readonly mappingService: StudentClassMappingService) {}

  @Post('assign')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Assign a student to a class (ADMIN/TEACHER only)' })
  @ApiResponse({
    status: 201,
    description: 'Student assigned',
    type: StudentClassMappingResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Student or class not found' })
  @ApiResponse({
    status: 409,
    description: 'Student already assigned to a class',
  })
  assignStudent(
    @Body() dto: CreateStudentClassMappingDto,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.mappingService.assignStudentToClass(dto, user.schemaName);
  }

  @Post('bulk-assign')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Bulk assign students to a class (ADMIN only)' })
  @ApiResponse({ status: 201, description: 'Bulk assignment completed' })
  bulkAssign(@Body() dto: BulkAssignStudentsDto, @CurrentUser() user: any) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.mappingService.bulkAssignStudents(
      dto.studentRollNumbers,
      dto.classId,
      user.schemaName,
    );
  }

  @Patch('transfer/:rollNumber')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Transfer a student to another class (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Student transferred',
    type: StudentClassMappingResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Student or class not found' })
  transferStudent(
    @Param('rollNumber') rollNumber: string,
    @Body() dto: TransferStudentDto,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.mappingService.transferStudent(
      rollNumber,
      dto,
      user.schemaName,
    );
  }

  @Get('class/:classId/students')
  @Roles('ADMIN', 'TEACHER')
  @ApiOperation({ summary: 'Get all students in a class (ADMIN/TEACHER only)' })
  @ApiResponse({
    status: 200,
    description: 'Students retrieved',
    type: [StudentClassMappingResponseDto],
  })
  getStudentsByClass(
    @Param('classId') classId: string,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.mappingService.getStudentsByClass(classId, user.schemaName);
  }

  @Get('student/:rollNumber/class')
  @Roles('ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  @ApiOperation({ summary: 'Get class assigned to a student' })
  @ApiResponse({
    status: 200,
    description: 'Class retrieved',
    type: StudentClassMappingResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Student not assigned to any class',
  })
  getClassByStudent(
    @Param('rollNumber') rollNumber: string,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.mappingService.getClassByStudent(rollNumber, user.schemaName);
  }

  @Delete('student/:rollNumber')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a student from their class (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'Student removed from class' })
  @ApiResponse({
    status: 404,
    description: 'Student not assigned to any class',
  })
  removeStudent(
    @Param('rollNumber') rollNumber: string,
    @CurrentUser() user: any,
  ) {
    if (!user.schemaName) {
      throw new Error('Schema name not found in user context');
    }
    return this.mappingService.removeStudentFromClass(
      rollNumber,
      user.schemaName,
    );
  }
}
