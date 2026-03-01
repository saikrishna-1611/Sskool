import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsInt,
  IsBoolean,
  IsDateString,
  IsIn,
  Min,
  Max,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTeacherDto {
  @ApiProperty({
    example: 'T001',
    description: 'Unique teacher ID (Primary Key)',
  })
  @IsString()
  teacherId: string;

  @ApiProperty({ example: 'Dr. Jane Smith' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'jane.smith@school.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: '+1234567890' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: 'Mathematics' })
  @IsString()
  @IsOptional()
  subject?: string;

  @ApiPropertyOptional({ example: 'PhD in Mathematics' })
  @IsString()
  @IsOptional()
  qualification?: string;

  @ApiPropertyOptional({ example: 15 })
  @IsNumber()
  @Min(0)
  @Max(50)
  @IsOptional()
  experience?: number;

  @ApiPropertyOptional({ example: 'T000', description: 'Reporting teacher ID' })
  @IsString()
  @IsOptional()
  reportingTeacherId?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateTeacherDto extends PartialType(CreateTeacherDto) {
  @ApiPropertyOptional({ example: 'T001' })
  @IsString()
  @IsOptional()
  teacherId?: string;
}

export class TeacherFilterDto {
  @ApiPropertyOptional({ example: 'Jane' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ example: 'Mathematics' })
  @IsString()
  @IsOptional()
  subject?: string;

  @ApiPropertyOptional({
    example: 5,
    description: 'Minimum experience in years',
  })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  minExperience?: number;

  @ApiPropertyOptional({
    example: 20,
    description: 'Maximum experience in years',
  })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  maxExperience?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  @IsOptional()
  limit?: number = 10;

  @ApiPropertyOptional({ example: 'name', default: 'createdAt' })
  @IsString()
  @IsOptional()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({
    example: 'asc',
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsIn(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class TeacherResponseDto {
  @ApiProperty()
  teacherId: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  email?: string;

  @ApiPropertyOptional()
  phone?: string;

  @ApiPropertyOptional()
  subject?: string;

  @ApiPropertyOptional()
  qualification?: string;

  @ApiPropertyOptional()
  experience?: number;

  @ApiPropertyOptional()
  reportingTeacherId?: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  joinedAt: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PaginatedTeachersResponseDto {
  @ApiProperty({ type: [TeacherResponseDto] })
  data: TeacherResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

export class BulkCreateTeacherDto {
  @ApiProperty({ type: [CreateTeacherDto] })
  teachers: CreateTeacherDto[];
}

export class BulkDeactivateTeacherDto {
  @ApiProperty({ type: [String], example: ['T001', 'T002', 'T003'] })
  @IsString({ each: true })
  teacherIds: string[];
}

export class TeacherStatisticsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  active: number;

  @ApiProperty()
  inactive: number;

  @ApiProperty()
  bySubject: { subject: string; count: number }[];

  @ApiProperty()
  avgExperience: number;

  @ApiProperty()
  withoutSubject: number;
}
