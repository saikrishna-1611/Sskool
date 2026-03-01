import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsInt,
  IsBoolean,
  IsDateString,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStudentDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  name: string;

  @ApiProperty({
    example: '10A-001',
    description: 'Unique roll number (Primary Key)',
  })
  @IsString()
  rollNumber: string;

  @ApiPropertyOptional({ example: 'john.doe@example.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: '+1234567890' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: 15 })
  @IsInt()
  @Min(3)
  @Max(100)
  @IsOptional()
  age?: number;

  @ApiPropertyOptional({ example: '2008-05-15' })
  @IsDateString()
  @IsOptional()
  dateOfBirth?: string;

  @ApiProperty({ example: 'REG2024001' })
  @IsString()
  registrationNumber: string;

  @ApiPropertyOptional({ example: '10A', description: 'Class ID' })
  @IsString()
  @IsOptional()
  classId?: string;

  @ApiPropertyOptional({
    example: ['T001', 'T002'],
    description: 'Array of teacher IDs to assign to this student',
    type: [String],
  })
  @IsString({ each: true })
  @IsOptional()
  teacherIds?: string[];

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  parentId?: number;

  @ApiPropertyOptional({ example: 'https://example.com/photo.jpg' })
  @IsString()
  @IsOptional()
  photoUrl?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  feeId?: number;

  @ApiPropertyOptional({ example: '123 Main St, City' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ example: 'O+' })
  @IsString()
  @IsOptional()
  bloodGroup?: string;

  @ApiPropertyOptional({ example: 'Male', enum: ['Male', 'Female', 'Other'] })
  @IsIn(['Male', 'Female', 'Other'])
  @IsOptional()
  gender?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateStudentDto extends PartialType(CreateStudentDto) {}

export class StudentFilterDto {
  @ApiPropertyOptional({ example: 'John' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ example: '10A' })
  @IsString()
  @IsOptional()
  classId?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  parentId?: number;

  @ApiPropertyOptional({ example: 'Male' })
  @IsString()
  @IsOptional()
  gender?: string;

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

export class StudentResponseDto {
  @ApiProperty({ description: 'Roll number (Primary Key)' })
  rollNumber: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  email?: string;

  @ApiPropertyOptional()
  phone?: string;

  @ApiPropertyOptional()
  age?: number;

  @ApiPropertyOptional()
  dateOfBirth?: Date;

  @ApiProperty()
  registrationNumber: string;

  @ApiPropertyOptional()
  classId?: string;

  @ApiPropertyOptional()
  parentId?: number;

  @ApiPropertyOptional()
  photoUrl?: string;

  @ApiPropertyOptional()
  feeId?: number;

  @ApiPropertyOptional()
  address?: string;

  @ApiPropertyOptional()
  bloodGroup?: string;

  @ApiPropertyOptional()
  gender?: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  joinedAt: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PaginatedStudentsResponseDto {
  @ApiProperty({ type: [StudentResponseDto] })
  data: StudentResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

export class BulkCreateStudentDto {
  @ApiProperty({ type: [CreateStudentDto] })
  students: CreateStudentDto[];
}

export class BulkDeactivateDto {
  @ApiProperty({ type: [String], example: ['10A-001', '10A-002', '10A-003'] })
  @IsString({ each: true })
  rollNumbers: string[];
}

export class StudentStatisticsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  active: number;

  @ApiProperty()
  inactive: number;

  @ApiProperty()
  byGender: { gender: string; count: number }[];

  @ApiProperty()
  byClass: { classId: number | string; count: number }[];

  @ApiProperty()
  withoutParent: number;

  @ApiProperty()
  withoutClass: number;
}
