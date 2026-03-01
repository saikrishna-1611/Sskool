import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  IsBoolean,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateClassDto {
  @ApiProperty({ example: '10A', description: 'Unique class identifier' })
  @IsString()
  classId: string;

  @ApiProperty({ example: 'Class 10 Section A' })
  @IsString()
  className: string;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  @Max(12)
  grade: number;

  @ApiProperty({ example: 'A' })
  @IsString()
  section: string;

  @ApiPropertyOptional({
    example: 'T001',
    description: 'Teacher ID assigned as class teacher',
  })
  @IsString()
  @IsOptional()
  classTeacherId?: string;

  @ApiPropertyOptional({ example: '10A-001' })
  @IsString()
  @IsOptional()
  classLeaderRollNo?: string;

  @ApiPropertyOptional({ example: '101' })
  @IsString()
  @IsOptional()
  roomNumber?: string;

  @ApiPropertyOptional({ example: 40 })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @ApiProperty({ example: '2024-2025' })
  @IsString()
  academicYear: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateClassDto extends PartialType(CreateClassDto) {}

export class ClassFilterDto {
  @ApiPropertyOptional({ example: 10 })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  grade?: number;

  @ApiPropertyOptional({ example: 'A' })
  @IsString()
  @IsOptional()
  section?: string;

  @ApiPropertyOptional({ example: '2024-2025' })
  @IsString()
  @IsOptional()
  academicYear?: string;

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
}

export class ClassResponseDto {
  @ApiProperty()
  classId: string;

  @ApiProperty()
  className: string;

  @ApiProperty()
  grade: number;

  @ApiProperty()
  section: string;

  @ApiPropertyOptional()
  classTeacherId?: string;

  @ApiPropertyOptional()
  classLeaderRollNo?: string;

  @ApiPropertyOptional()
  roomNumber?: string;

  @ApiPropertyOptional()
  capacity?: number;

  @ApiProperty()
  academicYear: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiPropertyOptional()
  _count?: {
    students: number;
    classMappings: number;
  };
}

export class ClassStatisticsDto {
  @ApiProperty()
  totalClasses: number;

  @ApiProperty()
  activeClasses: number;

  @ApiProperty()
  totalStudents: number;

  @ApiProperty()
  byGrade: { grade: number; count: number }[];

  @ApiProperty()
  averageStudentsPerClass: number;
}

export class PaginatedClassesResponseDto {
  @ApiProperty({ type: [ClassResponseDto] })
  data: ClassResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}
