import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class CreateStudentTeacherMappingDto {
    @ApiProperty({ example: '10A-001', description: 'Student roll number' })
    @IsString()
    studentRollNumber: string;

    @ApiProperty({ example: 'T001', description: 'Teacher ID' })
    @IsString()
    teacherId: string;

    @ApiPropertyOptional({ example: 'Mathematics' })
    @IsString()
    @IsOptional()
    subject?: string;

    @ApiPropertyOptional({ example: 'Excellent student' })
    @IsString()
    @IsOptional()
    remarks?: string;
}

export class AssignTeacherToStudentsDto {
    @ApiProperty({ example: 'T001' })
    @IsString()
    teacherId: string;

    @ApiProperty({ type: [String], example: ['10A-001', '10A-002', '10A-003'] })
    @IsString({ each: true })
    studentRollNumbers: string[];

    @ApiPropertyOptional({ example: 'Mathematics' })
    @IsString()
    @IsOptional()
    subject?: string;

    @ApiPropertyOptional({ example: 'Assigned for Math tutoring' })
    @IsString()
    @IsOptional()
    remarks?: string;
}

export class AssignStudentToTeachersDto {
    @ApiProperty({ example: '10A-001' })
    @IsString()
    studentRollNumber: string;

    @ApiProperty({ type: [String], example: ['T001', 'T002', 'T003'] })
    @IsString({ each: true })
    teacherIds: string[];

    @ApiPropertyOptional({ example: 'Physics' })
    @IsString()
    @IsOptional()
    subject?: string;

    @ApiPropertyOptional({ example: 'Multiple subject teachers' })
    @IsString()
    @IsOptional()
    remarks?: string;
}

export class UpdateStudentTeacherMappingDto {
    @ApiPropertyOptional({ example: 'Physics' })
    @IsString()
    @IsOptional()
    subject?: string;

    @ApiPropertyOptional({ example: 'Updated remarks' })
    @IsString()
    @IsOptional()
    remarks?: string;
}

export class StudentTeacherMappingResponseDto {
    @ApiProperty()
    id: number;

    @ApiProperty()
    studentRollNumber: string;

    @ApiProperty()
    teacherId: string;

    @ApiPropertyOptional()
    subject?: string;

    @ApiPropertyOptional()
    remarks?: string;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;
}
