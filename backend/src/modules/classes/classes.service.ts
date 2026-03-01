import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { TenantPrismaManager } from '../../prisma/tenant-prisma.manager';
import {
  CreateClassDto,
  UpdateClassDto,
  ClassFilterDto,
  PaginatedClassesResponseDto,
} from './dto/class.dto';

@Injectable()
export class ClassesService {
  private readonly logger = new Logger(ClassesService.name);

  constructor(private readonly tenantManager: TenantPrismaManager) {}

  async create(dto: CreateClassDto, schemaName: string) {
    this.logger.log(`Creating class in schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    try {
      // Check if classId already exists
      const existing = await prisma.class.findUnique({
        where: { classId: dto.classId },
      });

      if (existing) {
        throw new ConflictException('Class ID already exists');
      }

      // Check unique constraint: grade + section + academicYear
      const duplicateCombo = await prisma.class.findFirst({
        where: {
          grade: dto.grade,
          section: dto.section,
          academicYear: dto.academicYear,
        },
      });

      if (duplicateCombo) {
        throw new ConflictException(
          `A class with grade ${dto.grade}, section ${dto.section}, and academic year ${dto.academicYear} already exists (${duplicateCombo.classId})`,
        );
      }

      const classData = await prisma.class.create({
        data: dto,
        include: {
          _count: {
            select: {
              students: true,
              classMappings: true,
            },
          },
        },
      });

      this.logger.log(`Class created: ${classData.classId}`);
      return classData;
    } catch (error) {
      this.logger.error(`Error creating class: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAll(
    schemaName: string,
    filters?: ClassFilterDto,
  ): Promise<PaginatedClassesResponseDto> {
    this.logger.log(`Fetching classes from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (filters?.grade !== undefined) where.grade = filters.grade;
    if (filters?.section) where.section = filters.section;
    if (filters?.academicYear) where.academicYear = filters.academicYear;
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;

    const [classes, total] = await Promise.all([
      prisma.class.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ grade: 'asc' }, { section: 'asc' }],
        include: {
          _count: {
            select: {
              students: true,
              classMappings: true,
            },
          },
        },
      }),
      prisma.class.count({ where }),
    ]);

    this.logger.log(`Found ${classes.length} classes out of ${total} total`);

    return {
      data: classes as any,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(classId: string, schemaName: string) {
    this.logger.log(`Fetching class ${classId} from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const classData = await prisma.class.findUnique({
      where: { classId },
      include: {
        _count: {
          select: {
            students: true,
            classMappings: true,
          },
        },
      },
    });

    if (!classData) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    return classData;
  }

  async getClassWithStudents(classId: string, schemaName: string) {
    this.logger.log(
      `Fetching class ${classId} with students from schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    const classData = await prisma.class.findUnique({
      where: { classId },
      include: {
        students: {
          where: { isActive: true },
          orderBy: { rollNumber: 'asc' },
        },
        classMappings: {
          where: { status: 'active' },
          include: {
            student: true,
          },
        },
        _count: {
          select: {
            students: true,
            classMappings: true,
          },
        },
      },
    });

    if (!classData) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    // Calculate boys and girls count
    const boysCount = classData.students.filter(
      (s) => s.gender === 'Male',
    ).length;
    const girlsCount = classData.students.filter(
      (s) => s.gender === 'Female',
    ).length;

    return {
      ...classData,
      boysCount,
      girlsCount,
      totalStudents: classData.students.length,
    };
  }

  async getStatistics(schemaName: string) {
    this.logger.log(`Fetching class statistics from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const [totalClasses, activeClasses, byGrade, totalStudents] =
      await Promise.all([
        prisma.class.count(),
        prisma.class.count({ where: { isActive: true } }),
        prisma.class.groupBy({
          by: ['grade'],
          _count: true,
          orderBy: { grade: 'asc' },
        }),
        prisma.student.count({ where: { isActive: true } }),
      ]);

    const averageStudentsPerClass =
      activeClasses > 0 ? totalStudents / activeClasses : 0;

    return {
      totalClasses,
      activeClasses,
      totalStudents,
      byGrade: byGrade.map((g) => ({
        grade: g.grade,
        count: g._count,
      })),
      averageStudentsPerClass: Math.round(averageStudentsPerClass * 100) / 100,
    };
  }

  async update(classId: string, dto: UpdateClassDto, schemaName: string) {
    this.logger.log(`Updating class ${classId} in schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    await this.findOne(classId, schemaName);

    // If updating classId, check for conflicts
    if (dto.classId && dto.classId !== classId) {
      const existing = await prisma.class.findUnique({
        where: { classId: dto.classId },
      });

      if (existing) {
        throw new ConflictException('Class ID already exists');
      }
    }

    const classData = await prisma.class.update({
      where: { classId },
      data: dto,
      include: {
        _count: {
          select: {
            students: true,
            classMappings: true,
          },
        },
      },
    });

    this.logger.log(`Class ${classId} updated successfully`);
    return classData;
  }

  async remove(classId: string, schemaName: string) {
    this.logger.log(`Deleting class ${classId} from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    await this.findOne(classId, schemaName);

    // Check if class has students
    const studentsCount = await prisma.student.count({
      where: { classId },
    });

    if (studentsCount > 0) {
      throw new ConflictException(
        `Cannot delete class with ${studentsCount} students. Please reassign or remove students first.`,
      );
    }

    await prisma.class.delete({
      where: { classId },
    });

    this.logger.log(`Class ${classId} deleted successfully`);
    return { message: 'Class deleted successfully' };
  }
}
