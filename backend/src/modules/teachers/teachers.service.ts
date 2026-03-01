import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { TenantPrismaManager } from '../../prisma/tenant-prisma.manager';
import {
  CreateTeacherDto,
  UpdateTeacherDto,
  TeacherFilterDto,
  BulkCreateTeacherDto,
  BulkDeactivateTeacherDto,
} from './dto/teacher.dto';

@Injectable()
export class TeachersService {
  constructor(private readonly tenantManager: TenantPrismaManager) {}

  async findAll(filters: TeacherFilterDto, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);
    const {
      search,
      subject,
      minExperience,
      maxExperience,
      isActive,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const where: any = {};

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { teacherId: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (subject) {
      where.subject = { contains: subject, mode: 'insensitive' };
    }

    if (minExperience !== undefined || maxExperience !== undefined) {
      where.experience = {};
      if (minExperience !== undefined) where.experience.gte = minExperience;
      if (maxExperience !== undefined) where.experience.lte = maxExperience;
    }

    const [data, total] = await Promise.all([
      db.teacher.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          reportingTeacher: {
            select: { teacherId: true, name: true },
          },
          subordinates: {
            select: { teacherId: true, name: true },
          },
        },
      }),
      db.teacher.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(teacherId: string, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);
    const teacher = await db.teacher.findUnique({
      where: { teacherId },
      include: {
        reportingTeacher: {
          select: { teacherId: true, name: true, subject: true },
        },
        subordinates: {
          select: { teacherId: true, name: true, subject: true },
        },
        classesHandling: {
          include: {
            class: {
              select: { classId: true, className: true, section: true },
            },
          },
        },
      },
    });

    if (!teacher) {
      throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
    }

    return teacher;
  }

  async create(dto: CreateTeacherDto, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    // Check if teacherId already exists
    const existing = await db.teacher.findUnique({
      where: { teacherId: dto.teacherId },
    });

    if (existing) {
      throw new ConflictException(
        `Teacher with ID ${dto.teacherId} already exists`,
      );
    }

    // Validate reportingTeacherId if provided
    if (dto.reportingTeacherId) {
      const supervisor = await db.teacher.findUnique({
        where: { teacherId: dto.reportingTeacherId },
      });
      if (!supervisor) {
        throw new BadRequestException(
          `Supervisor with ID ${dto.reportingTeacherId} not found`,
        );
      }
    }

    return db.teacher.create({
      data: dto,
    });
  }

  async update(teacherId: string, dto: UpdateTeacherDto, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    // Check if teacher exists
    const existing = await db.teacher.findUnique({ where: { teacherId } });
    if (!existing) {
      throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
    }

    // If updating teacherId, check for conflicts
    if (dto.teacherId && dto.teacherId !== teacherId) {
      const conflict = await db.teacher.findUnique({
        where: { teacherId: dto.teacherId },
      });
      if (conflict) {
        throw new ConflictException(
          `Teacher with ID ${dto.teacherId} already exists`,
        );
      }
    }

    // Validate reportingTeacherId if provided
    if (dto.reportingTeacherId) {
      const supervisor = await db.teacher.findUnique({
        where: { teacherId: dto.reportingTeacherId },
      });
      if (!supervisor) {
        throw new BadRequestException(
          `Supervisor with ID ${dto.reportingTeacherId} not found`,
        );
      }
      // Prevent circular reporting
      if (dto.reportingTeacherId === teacherId) {
        throw new BadRequestException('Teacher cannot report to themselves');
      }
    }

    return db.teacher.update({
      where: { teacherId },
      data: dto,
    });
  }

  async remove(teacherId: string, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    const teacher = await db.teacher.findUnique({ where: { teacherId } });
    if (!teacher) {
      throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
    }

    return db.teacher.update({
      where: { teacherId },
      data: { isActive: false },
    });
  }

  async activate(teacherId: string, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    const teacher = await db.teacher.findUnique({ where: { teacherId } });
    if (!teacher) {
      throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
    }

    return db.teacher.update({
      where: { teacherId },
      data: { isActive: true },
    });
  }

  async bulkCreate(dto: BulkCreateTeacherDto, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    // Validate all teacherIds are unique
    const teacherIds = dto.teachers.map((t) => t.teacherId);
    const uniqueIds = new Set(teacherIds);
    if (uniqueIds.size !== teacherIds.length) {
      throw new BadRequestException('Duplicate teacher IDs in bulk create');
    }

    // Check for existing teachers
    const existing = await db.teacher.findMany({
      where: { teacherId: { in: teacherIds } },
    });

    if (existing.length > 0) {
      throw new ConflictException(
        `Teachers already exist: ${existing.map((t) => t.teacherId).join(', ')}`,
      );
    }

    const result = await db.teacher.createMany({
      data: dto.teachers,
    });

    return { created: result.count };
  }

  async bulkDeactivate(dto: BulkDeactivateTeacherDto, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    const result = await db.teacher.updateMany({
      where: { teacherId: { in: dto.teacherIds } },
      data: { isActive: false },
    });

    return { deactivated: result.count };
  }

  async getStatistics(schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    const [total, active, inactive, bySubject, avgExp, withoutSubject] =
      await Promise.all([
        db.teacher.count(),
        db.teacher.count({ where: { isActive: true } }),
        db.teacher.count({ where: { isActive: false } }),
        db.teacher.groupBy({
          by: ['subject'],
          _count: true,
          where: { subject: { not: null } },
        }),
        db.teacher.aggregate({
          _avg: { experience: true },
        }),
        db.teacher.count({ where: { subject: null } }),
      ]);

    return {
      total,
      active,
      inactive,
      bySubject: bySubject.map((s) => ({
        subject: s.subject || 'Unknown',
        count: s._count,
      })),
      avgExperience: avgExp._avg.experience || 0,
      withoutSubject,
    };
  }

  async getTeachersBySubject(subject: string, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    return db.teacher.findMany({
      where: {
        subject: { contains: subject, mode: 'insensitive' },
        isActive: true,
      },
      orderBy: { experience: 'desc' },
    });
  }

  async getSubordinates(teacherId: string, schemaName: string) {
    const db = this.tenantManager.getClient(schemaName);

    const teacher = await db.teacher.findUnique({
      where: { teacherId },
      include: {
        subordinates: {
          where: { isActive: true },
          include: {
            classesHandling: {
              include: {
                class: {
                  select: { classId: true, className: true, section: true },
                },
              },
            },
          },
        },
      },
    });

    if (!teacher) {
      throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
    }

    return teacher.subordinates;
  }
}
