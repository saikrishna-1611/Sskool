import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
} from 'class-validator';

export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
  PARENT = 'PARENT',
}

// ── SUPER ADMIN Registration (no school needed) ──
export class RegisterSuperAdminDto {
  @ApiProperty({ example: 'Super Admin' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'superadmin@sskool.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePass123!', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;
}

// ── School Registration (creates school + admin user) ──
export class RegisterSchoolDto {
  @ApiProperty({ example: 'Sunrise Academy' })
  @IsString()
  schoolName: string;

  @ApiProperty({ example: 'John Admin' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'admin@sunrise.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ enum: Role, default: Role.ADMIN })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

// ── Login ──
export class LoginDto {
  @ApiProperty({ example: 'admin@sunrise.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  password: string;
}

// ── Refresh Token ──
export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken: string;
}

// ── Response DTOs ──
export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };

  @ApiPropertyOptional()
  school?: {
    id: number;
    name: string;
    schemaName: string;
  };
}
