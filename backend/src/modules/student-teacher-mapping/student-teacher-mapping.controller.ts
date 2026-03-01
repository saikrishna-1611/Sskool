import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { StudentTeacherMappingService } from './student-teacher-mapping.service';
import {
    CreateStudentTeacherMappingDto,
    AssignTeacherToStudentsDto,
    AssignStudentToTeachersDto,
    UpdateStudentTeacherMappingDto,
    StudentTeacherMappingResponseDto,
} from './dto/student-teacher-mapping.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantUser } from '../../middleware/tenant.middleware';

@ApiTags('Student-Teacher Mapping')
@ApiBearerAuth()
@Controller('student-teacher-mapping')
export class StudentTeacherMappingController {
    constructor(
        private readonly mappingService: StudentTeacherMappingService,
    ) {}

    @Post()
    @ApiOperation({ summary: 'Create a student-teacher mapping' })
    @ApiResponse({
        status: 201,
        description: 'Mapping created successfully',
        type: StudentTeacherMappingResponseDto,
    })
    create(
        @Body() dto: CreateStudentTeacherMappingDto,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.create(dto, user.schemaName);
    }

    @Post('assign-teacher-to-students')
    @ApiOperation({ summary: 'Assign one teacher to multiple students' })
    @ApiResponse({
        status: 201,
        description: 'Teacher assigned to students successfully',
    })
    assignTeacherToStudents(
        @Body() dto: AssignTeacherToStudentsDto,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.assignTeacherToStudents(dto, user.schemaName);
    }

    @Post('assign-student-to-teachers')
    @ApiOperation({ summary: 'Assign one student to multiple teachers' })
    @ApiResponse({
        status: 201,
        description: 'Student assigned to teachers successfully',
    })
    assignStudentToTeachers(
        @Body() dto: AssignStudentToTeachersDto,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.assignStudentToTeachers(dto, user.schemaName);
    }

    @Get('student/:rollNumber')
    @ApiOperation({ summary: 'Get all teachers for a student' })
    @ApiResponse({
        status: 200,
        description: 'Teachers retrieved successfully',
        type: [StudentTeacherMappingResponseDto],
    })
    findByStudent(
        @Param('rollNumber') rollNumber: string,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.findByStudent(rollNumber, user.schemaName);
    }

    @Get('teacher/:teacherId')
    @ApiOperation({ summary: 'Get all students for a teacher' })
    @ApiResponse({
        status: 200,
        description: 'Students retrieved successfully',
        type: [StudentTeacherMappingResponseDto],
    })
    findByTeacher(
        @Param('teacherId') teacherId: string,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.findByTeacher(teacherId, user.schemaName);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get mapping by ID' })
    @ApiResponse({
        status: 200,
        description: 'Mapping retrieved successfully',
        type: StudentTeacherMappingResponseDto,
    })
    findOne(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.findOne(id, user.schemaName);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update a mapping' })
    @ApiResponse({
        status: 200,
        description: 'Mapping updated successfully',
        type: StudentTeacherMappingResponseDto,
    })
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateStudentTeacherMappingDto,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.update(id, dto, user.schemaName);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a mapping' })
    @ApiResponse({
        status: 200,
        description: 'Mapping deleted successfully',
    })
    remove(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.remove(id, user.schemaName);
    }

    @Delete('student/:rollNumber/teacher/:teacherId')
    @ApiOperation({ summary: 'Remove all mappings between a student and teacher' })
    @ApiResponse({
        status: 200,
        description: 'Mappings deleted successfully',
    })
    removeByStudentAndTeacher(
        @Param('rollNumber') rollNumber: string,
        @Param('teacherId') teacherId: string,
        @CurrentUser() user: TenantUser,
    ) {
        if (!user.schemaName) throw new Error('Schema name not found');
        return this.mappingService.removeByStudentAndTeacher(
            rollNumber,
            teacherId,
            user.schemaName,
        );
    }
}
