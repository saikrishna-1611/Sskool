import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn } from 'class-validator';

export class CreateStudentClassMappingDto {
  @ApiProperty({ example: '10A-001' })
  @IsString()
  studentRollNumber: string;

  @ApiProperty({ example: '10A' })
  @IsString()
  classId: string;

  @ApiPropertyOptional({
    example: 'active',
    enum: ['active', 'transferred', 'dropped'],
  })
  @IsIn(['active', 'transferred', 'dropped'])
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: 'Transferred from 10B' })
  @IsString()
  @IsOptional()
  remarks?: string;
}

export class UpdateStudentClassMappingDto extends PartialType(
  CreateStudentClassMappingDto,
) {}

export class BulkAssignStudentsDto {
  @ApiProperty({ type: [String], example: ['10A-001', '10A-002', '10A-003'] })
  @IsString({ each: true })
  studentRollNumbers: string[];

  @ApiProperty({ example: '10A' })
  @IsString()
  classId: string;
}

export class TransferStudentDto {
  @ApiProperty({ example: '10B' })
  @IsString()
  newClassId: string;

  @ApiPropertyOptional({ example: 'Transferred due to performance' })
  @IsString()
  @IsOptional()
  remarks?: string;
}

export class StudentClassMappingResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  studentRollNumber: string;

  @ApiProperty()
  classId: string;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional()
  remarks?: string;

  @ApiProperty()
  enrolledAt: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiPropertyOptional()
  student?: any;

  @ApiPropertyOptional()
  class?: any;
}
