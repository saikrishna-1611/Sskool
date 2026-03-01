import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  InternalServerErrorException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { execSync } from 'child_process';
import * as path from 'path';
import { MasterPrismaService } from '../../prisma/prisma.service';
import {
  RegisterSuperAdminDto,
  RegisterSchoolDto,
  LoginDto,
  RefreshTokenDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly master: MasterPrismaService,
    private readonly jwtService: JwtService,
  ) {}

  // ────────────────────────────────────────────────────────
  // REGISTER SUPER ADMIN (no school, can access all)
  // ────────────────────────────────────────────────────────
  async registerSuperAdmin(dto: RegisterSuperAdminDto) {
    try {
      this.logger.log(`Registering Super Admin: ${dto.email}`);

      const existing = await this.master.user.findUnique({
        where: { email: dto.email },
      });
      if (existing) {
        this.logger.warn(`Email already exists: ${dto.email}`);
        throw new ConflictException('Email already registered');
      }

      const hashedPassword = await bcrypt.hash(dto.password, 12);

      const user = await this.master.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: hashedPassword,
          role: 'SUPER_ADMIN',
          schoolId: null,
        },
      });

      this.logger.log(`Super Admin created successfully: ID ${user.id}`);

      const { accessToken, refreshToken } = await this._generateTokens(
        user.id,
        null,
        null,
        user.role,
      );

      return {
        message: 'Super Admin registered successfully',
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error registering Super Admin: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  // ────────────────────────────────────────────────────────
  // REGISTER SCHOOL (creates tenant schema + admin user)
  // ────────────────────────────────────────────────────────
  async registerSchool(dto: RegisterSchoolDto) {
    try {
      this.logger.log(`Starting school registration: ${dto.schoolName}`);
      this.logger.log(`Admin email: ${dto.email}`);

      // Check if email exists
      this.logger.log('Checking if email already exists...');
      const existing = await this.master.user.findUnique({
        where: { email: dto.email },
      });
      if (existing) {
        this.logger.warn(`Email already exists: ${dto.email}`);
        throw new ConflictException('Email already registered');
      }

      const slug = dto.schoolName
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');

      this.logger.log(`Generated slug: ${slug}`);

      // Create school
      this.logger.log('Creating school record...');
      const school = await this.master.school.create({
        data: {
          name: dto.schoolName,
          slug,
          schemaName: `school_temp_${Date.now()}`,
        },
      });
      this.logger.log(`School created with ID: ${school.id}`);

      const schemaName = `school_${school.id}`;
      this.logger.log(`Final schema name: ${schemaName}`);

      // Update with real schema name
      this.logger.log('Updating school with final schema name...');
      await this.master.school.update({
        where: { id: school.id },
        data: { schemaName },
      });

      // Create PostgreSQL schema for this tenant
      this.logger.log(`Creating PostgreSQL schema: ${schemaName}`);
      await this._createTenantSchema(schemaName);
      this.logger.log('Tenant schema created successfully');

      // Create admin user
      this.logger.log('Hashing password...');
      const hashedPassword = await bcrypt.hash(dto.password, 12);

      this.logger.log('Creating admin user...');
      const user = await this.master.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: hashedPassword,
          role: dto.role ?? 'ADMIN',
          schoolId: school.id,
        },
      });
      this.logger.log(`Admin user created with ID: ${user.id}`);

      this.logger.log('Generating tokens...');
      const { accessToken, refreshToken } = await this._generateTokens(
        user.id,
        school.id,
        schemaName,
        user.role,
      );

      this.logger.log('School registration completed successfully');

      return {
        message: 'School registered successfully',
        accessToken,
        refreshToken,
        school: {
          id: school.id,
          name: school.name,
          slug,
          schemaName,
        },
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error registering school: ${error.message}`,
        error.stack,
      );
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to register school: ${error.message}`,
      );
    }
  }

  // ────────────────────────────────────────────────────────
  // LOGIN
  // ────────────────────────────────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.master.user.findUnique({
      where: { email: dto.email },
      include: { school: true },
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive)
      throw new UnauthorizedException('Account is deactivated');

    // Super admin has no school
    if (user.role !== 'SUPER_ADMIN') {
      if (!user.school) throw new UnauthorizedException('School not found');
      if (!user.school.isActive)
        throw new UnauthorizedException('School is deactivated');
    }

    const { accessToken, refreshToken } = await this._generateTokens(
      user.id,
      user.schoolId,
      user.school?.schemaName || null,
      user.role,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      school: user.school
        ? {
            id: user.school.id,
            name: user.school.name,
            schemaName: user.school.schemaName,
          }
        : null,
    };
  }

  // ────────────────────────────────────────────────────────
  // REFRESH TOKEN
  // ────────────────────────────────────────────────────────
  async refreshToken(dto: RefreshTokenDto) {
    const storedToken = await this.master.refreshToken.findUnique({
      where: { token: dto.refreshToken },
      include: { user: { include: { school: true } } },
    });

    if (!storedToken) throw new UnauthorizedException('Invalid refresh token');

    if (storedToken.expiresAt < new Date()) {
      await this.master.refreshToken.delete({ where: { id: storedToken.id } });
      throw new UnauthorizedException('Refresh token expired');
    }

    const user = storedToken.user;

    // Delete old refresh token
    await this.master.refreshToken.delete({ where: { id: storedToken.id } });

    // Generate new tokens
    const { accessToken, refreshToken } = await this._generateTokens(
      user.id,
      user.schoolId,
      user.school?.schemaName || null,
      user.role,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  // ────────────────────────────────────────────────────────
  // LOGOUT
  // ────────────────────────────────────────────────────────
  async logout(refreshToken: string) {
    await this.master.refreshToken.deleteMany({
      where: { token: refreshToken },
    });
    return { message: 'Logged out successfully' };
  }

  // ────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ────────────────────────────────────────────────────────

  private async _createTenantSchema(schemaName: string) {
    try {
      const baseUrl = process.env.DATABASE_BASE_URL;
      if (!baseUrl) {
        this.logger.error('DATABASE_BASE_URL not set in environment');
        throw new InternalServerErrorException('DATABASE_BASE_URL not set');
      }

      this.logger.log(`Creating PostgreSQL schema: ${schemaName}`);
      await this.master.$executeRawUnsafe(
        `CREATE SCHEMA IF NOT EXISTS "${schemaName}"`,
      );
      this.logger.log(`Schema ${schemaName} created`);

      const tenantUrl = `${baseUrl}?schema=${schemaName}`;
      const schemaPath = path.join(
        process.cwd(),
        'prisma',
        'tenant',
        'schema.prisma',
      );

      this.logger.log(`Running Prisma migrations for ${schemaName}`);
      this.logger.log(`Schema path: ${schemaPath}`);
      this.logger.log(`Tenant URL: ${tenantUrl.replace(/:[^:@]+@/, ':****@')}`); // Hide password

      try {
        const output = execSync(
          `npx prisma db push --schema="${schemaPath}" --skip-generate --accept-data-loss`,
          {
            env: { ...process.env, TENANT_DATABASE_URL: tenantUrl },
            stdio: 'pipe',
            encoding: 'utf-8',
          },
        );
        this.logger.log(`Prisma migration output: ${output}`);
      } catch (err) {
        this.logger.error(`Prisma migration failed: ${err.message}`);
        this.logger.error(`Error output: ${err.stderr || err.stdout}`);

        this.logger.log(`Cleaning up failed schema: ${schemaName}`);
        await this.master.$executeRawUnsafe(
          `DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`,
        );

        throw new InternalServerErrorException(
          `Failed to initialize tenant schema: ${(err as Error).message}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Error in _createTenantSchema: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async _generateTokens(
    userId: number,
    schoolId: number | null,
    schemaName: string | null,
    role: string,
  ) {
    const accessToken = this.jwtService.sign(
      {
        sub: userId,
        schoolId,
        schemaName,
        role,
      },
      { expiresIn: '15m' }, // Short-lived access token
    );

    const refreshToken = this.jwtService.sign(
      { sub: userId },
      { expiresIn: '7d' }, // Long-lived refresh token
    );

    // Store refresh token in database
    await this.master.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return { accessToken, refreshToken };
  }
}
