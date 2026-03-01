import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { TenantPrismaManager } from '../../prisma/tenant-prisma.manager';
import {
  CreateStudentDto,
  UpdateStudentDto,
  StudentFilterDto,
  PaginatedStudentsResponseDto,
} from './dto/student.dto';
import * as XLSX from 'xlsx';
import { createObjectCsvWriter } from 'csv-writer';

@Injectable()
export class StudentsService {
  private readonly logger = new Logger(StudentsService.name);

  constructor(private readonly tenantManager: TenantPrismaManager) {}

  async create(dto: CreateStudentDto, schemaName: string) {
    this.logger.log(`Creating student in schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    // Check if roll number already exists
    const existingRoll = await prisma.student.findUnique({
      where: { rollNumber: dto.rollNumber },
    });

    if (existingRoll) {
      throw new ConflictException('Roll number already exists');
    }

    // Check if registration number already exists
    const existingReg = await prisma.student.findUnique({
      where: { registrationNumber: dto.registrationNumber },
    });

    if (existingReg) {
      throw new ConflictException('Registration number already exists');
    }

    // Validate classId if provided
    if (dto.classId) {
      const classExists = await prisma.class.findUnique({
        where: { classId: dto.classId },
      });
      if (!classExists) {
        throw new BadRequestException(`Class with ID ${dto.classId} not found`);
      }
    }

    // Validate teacherIds if provided
    if (dto.teacherIds && dto.teacherIds.length > 0) {
      const teachers = await prisma.teacher.findMany({
        where: { teacherId: { in: dto.teacherIds } },
      });
      if (teachers.length !== dto.teacherIds.length) {
        const foundIds = teachers.map((t) => t.teacherId);
        const missing = dto.teacherIds.filter((id) => !foundIds.includes(id));
        throw new BadRequestException(
          `Teachers not found: ${missing.join(', ')}`,
        );
      }
    }

    // Create student (exclude teacherIds from student data)
    const { teacherIds, ...studentData } = dto;
    const student = await prisma.student.create({
      data: {
        ...studentData,
        dateOfBirth: studentData.dateOfBirth
          ? new Date(studentData.dateOfBirth)
          : null,
      },
    });

    // Auto-create StudentClassMapping if classId is provided
    if (dto.classId) {
      try {
        await prisma.studentClassMapping.create({
          data: {
            studentRollNumber: student.rollNumber,
            classId: dto.classId,
            status: 'active',
            remarks: 'Auto-created during student registration',
          },
        });
        this.logger.log(
          `✓ Auto-created class mapping: ${student.rollNumber} → ${dto.classId}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to auto-create class mapping: ${error.message}`,
        );
      }
    }

    // Auto-create StudentTeacherMapping if teacherIds are provided
    if (teacherIds && teacherIds.length > 0) {
      try {
        const mappings = teacherIds.map((teacherId) => ({
          studentRollNumber: student.rollNumber,
          teacherId: teacherId,
          remarks: 'Auto-created during student registration',
        }));

        await prisma.studentTeacherMapping.createMany({
          data: mappings,
          skipDuplicates: true,
        });

        this.logger.log(
          `✓ Auto-created ${teacherIds.length} teacher mappings for student ${student.rollNumber}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to auto-create teacher mappings: ${error.message}`,
        );
      }
    }

    this.logger.log(`Student created with roll number: ${student.rollNumber}`);
    return student;
  }

  async bulkCreate(students: CreateStudentDto[], schemaName: string) {
    this.logger.log(
      `Bulk creating ${students.length} students in schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    const results = {
      success: [] as any[],
      failed: [] as any[],
    };

    for (const dto of students) {
      try {
        const student = await this.create(dto, schemaName);
        results.success.push(student);
      } catch (error) {
        results.failed.push({
          data: dto,
          error: error.message,
        });
      }
    }

    this.logger.log(
      `Bulk create completed: ${results.success.length} success, ${results.failed.length} failed`,
    );

    return results;
  }

  async findAll(
    schemaName: string,
    filters?: StudentFilterDto,
  ): Promise<PaginatedStudentsResponseDto> {
    this.logger.log(`Fetching students from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        {
          registrationNumber: { contains: filters.search, mode: 'insensitive' },
        },
        { rollNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters?.classId !== undefined) {
      where.classId = filters.classId;
    }

    if (filters?.parentId !== undefined) {
      where.parentId = filters.parentId;
    }

    if (filters?.gender) {
      where.gender = filters.gender;
    }

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    // Build orderBy
    const orderBy: any = {};
    if (filters?.sortBy) {
      orderBy[filters.sortBy] = filters.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      prisma.student.count({ where }),
    ]);

    this.logger.log(`Found ${students.length} students out of ${total} total`);

    return {
      data: students as any,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(rollNumber: string, schemaName: string) {
    this.logger.log(
      `Fetching student ${rollNumber} from schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    const student = await prisma.student.findUnique({
      where: { rollNumber },
    });

    if (!student) {
      throw new NotFoundException(
        `Student with roll number ${rollNumber} not found`,
      );
    }

    return student;
  }

  async getStatistics(schemaName: string) {
    this.logger.log(`Fetching student statistics from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const [
      total,
      active,
      inactive,
      byGender,
      byClass,
      withoutParent,
      withoutClass,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { isActive: true } }),
      prisma.student.count({ where: { isActive: false } }),
      prisma.student.groupBy({
        by: ['gender'],
        _count: true,
      }),
      prisma.student.groupBy({
        by: ['classId'],
        _count: true,
        orderBy: { classId: 'asc' },
      }),
      prisma.student.count({ where: { parentId: null } }),
      prisma.student.count({ where: { classId: null } }),
    ]);

    return {
      total,
      active,
      inactive,
      byGender: byGender.map((g) => ({
        gender: g.gender || 'Not specified',
        count: g._count,
      })),
      byClass: byClass.map((c) => ({
        classId: c.classId || 'Not assigned',
        count: c._count,
      })),
      withoutParent,
      withoutClass,
    };
  }

  async update(rollNumber: string, dto: UpdateStudentDto, schemaName: string) {
    this.logger.log(`Updating student ${rollNumber} in schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    // Check if student exists
    await this.findOne(rollNumber, schemaName);

    // If updating roll number, check for conflicts
    if (dto.rollNumber && dto.rollNumber !== rollNumber) {
      const existing = await prisma.student.findUnique({
        where: { rollNumber: dto.rollNumber },
      });

      if (existing) {
        throw new ConflictException('Roll number already exists');
      }
    }

    // If updating registration number, check for conflicts
    if (dto.registrationNumber) {
      const existing = await prisma.student.findFirst({
        where: {
          registrationNumber: dto.registrationNumber,
          rollNumber: { not: rollNumber },
        },
      });

      if (existing) {
        throw new ConflictException('Registration number already exists');
      }
    }

    const student = await prisma.student.update({
      where: { rollNumber },
      data: {
        ...dto,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      },
    });

    this.logger.log(`Student ${rollNumber} updated successfully`);
    return student;
  }

  async deactivate(rollNumber: string, schemaName: string) {
    this.logger.log(
      `Deactivating student ${rollNumber} in schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    await this.findOne(rollNumber, schemaName);

    const student = await prisma.student.update({
      where: { rollNumber },
      data: { isActive: false },
    });

    this.logger.log(`Student ${rollNumber} deactivated successfully`);
    return student;
  }

  async activate(rollNumber: string, schemaName: string) {
    this.logger.log(
      `Activating student ${rollNumber} in schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    const student = await prisma.student.update({
      where: { rollNumber },
      data: { isActive: true },
    });

    this.logger.log(`Student ${rollNumber} activated successfully`);
    return student;
  }

  async remove(rollNumber: string, schemaName: string) {
    this.logger.log(
      `Deleting student ${rollNumber} from schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    // Check if student exists
    await this.findOne(rollNumber, schemaName);

    await prisma.student.delete({
      where: { rollNumber },
    });

    this.logger.log(`Student ${rollNumber} deleted successfully`);
    return { message: 'Student deleted successfully' };
  }

  async bulkDeactivate(rollNumbers: string[], schemaName: string) {
    this.logger.log(
      `Bulk deactivating ${rollNumbers.length} students in schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    const result = await prisma.student.updateMany({
      where: { rollNumber: { in: rollNumbers } },
      data: { isActive: false },
    });

    this.logger.log(`Bulk deactivated ${result.count} students`);
    return {
      message: `${result.count} students deactivated successfully`,
      count: result.count,
    };
  }

  async getStudentsWithoutParent(schemaName: string) {
    this.logger.log(
      `Fetching students without parent from schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    return prisma.student.findMany({
      where: { parentId: null, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async getStudentsWithoutClass(schemaName: string) {
    this.logger.log(
      `Fetching students without class from schema: ${schemaName}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    return prisma.student.findMany({
      where: { classId: null, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async importFromFile(file: Express.Multer.File, schemaName: string) {
    this.logger.log(`Importing students from file: ${file.originalname}`);

    let students: any[] = [];

    try {
      if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
        // Parse CSV
        const workbook = XLSX.read(file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        students = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      } else if (
        file.mimetype ===
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.originalname.endsWith('.xlsx')
      ) {
        // Parse Excel
        const workbook = XLSX.read(file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        students = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      } else {
        throw new BadRequestException(
          'Invalid file format. Only CSV and XLSX are supported.',
        );
      }

      this.logger.log(`Parsed ${students.length} students from file`);

      // Transform and validate data
      const transformedStudents: CreateStudentDto[] = students.map(
        (row: any) => ({
          name: row.name || row.Name,
          rollNumber: row.rollNumber || row.RollNumber || row.roll_number,
          email: row.email || row.Email || undefined,
          phone: row.phone || row.Phone || undefined,
          age: row.age || row.Age ? parseInt(row.age || row.Age) : undefined,
          dateOfBirth:
            row.dateOfBirth ||
            row.DateOfBirth ||
            row.date_of_birth ||
            undefined,
          registrationNumber:
            row.registrationNumber ||
            row.RegistrationNumber ||
            row.registration_number,
          classId: row.classId || row.ClassId || row.class_id || undefined,
          parentId:
            row.parentId || row.ParentId || row.parent_id
              ? parseInt(row.parentId || row.ParentId || row.parent_id)
              : undefined,
          photoUrl: row.photoUrl || row.PhotoUrl || row.photo_url || undefined,
          feeId:
            row.feeId || row.FeeId || row.fee_id
              ? parseInt(row.feeId || row.FeeId || row.fee_id)
              : undefined,
          address: row.address || row.Address || undefined,
          bloodGroup:
            row.bloodGroup || row.BloodGroup || row.blood_group || undefined,
          gender: row.gender || row.Gender || undefined,
          isActive: row.isActive !== undefined ? row.isActive : true,
        }),
      );

      // Bulk create
      return this.bulkCreate(transformedStudents, schemaName);
    } catch (error) {
      this.logger.error(`Error importing students: ${error.message}`);
      throw new BadRequestException(
        `Failed to import students: ${error.message}`,
      );
    }
  }

  async exportToExcel(schemaName: string, filters?: StudentFilterDto) {
    this.logger.log(`Exporting students to Excel from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    // Build where clause (same as findAll)
    const where: any = {};

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        {
          registrationNumber: { contains: filters.search, mode: 'insensitive' },
        },
        { rollNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters?.classId !== undefined) where.classId = filters.classId;
    if (filters?.parentId !== undefined) where.parentId = filters.parentId;
    if (filters?.gender) where.gender = filters.gender;
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;

    const students = await prisma.student.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    this.logger.log(`Exporting ${students.length} students to Excel`);

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(
      students.map((s) => ({
        'Roll Number': s.rollNumber,
        Name: s.name,
        Email: s.email || '',
        Phone: s.phone || '',
        Age: s.age || '',
        'Date of Birth': s.dateOfBirth
          ? new Date(s.dateOfBirth).toISOString().split('T')[0]
          : '',
        'Registration Number': s.registrationNumber,
        'Class ID': s.classId || '',
        'Parent ID': s.parentId || '',
        Address: s.address || '',
        'Blood Group': s.bloodGroup || '',
        Gender: s.gender || '',
        'Is Active': s.isActive ? 'Yes' : 'No',
        'Joined At': new Date(s.joinedAt).toISOString().split('T')[0],
        'Created At': new Date(s.createdAt).toISOString().split('T')[0],
      })),
    );

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return buffer;
  }

  async exportToCSV(schemaName: string, filters?: StudentFilterDto) {
    this.logger.log(`Exporting students to CSV from schema: ${schemaName}`);
    const prisma = this.tenantManager.getClient(schemaName);

    // Build where clause (same as findAll)
    const where: any = {};

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        {
          registrationNumber: { contains: filters.search, mode: 'insensitive' },
        },
        { rollNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters?.classId !== undefined) where.classId = filters.classId;
    if (filters?.parentId !== undefined) where.parentId = filters.parentId;
    if (filters?.gender) where.gender = filters.gender;
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;

    const students = await prisma.student.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    this.logger.log(`Exporting ${students.length} students to CSV`);

    // Convert to CSV format
    const csvData = students.map((s) => ({
      rollNumber: s.rollNumber,
      name: s.name,
      email: s.email || '',
      phone: s.phone || '',
      age: s.age || '',
      dateOfBirth: s.dateOfBirth
        ? new Date(s.dateOfBirth).toISOString().split('T')[0]
        : '',
      registrationNumber: s.registrationNumber,
      classId: s.classId || '',
      parentId: s.parentId || '',
      address: s.address || '',
      bloodGroup: s.bloodGroup || '',
      gender: s.gender || '',
      isActive: s.isActive ? 'Yes' : 'No',
      joinedAt: new Date(s.joinedAt).toISOString().split('T')[0],
      createdAt: new Date(s.createdAt).toISOString().split('T')[0],
    }));

    // Generate CSV using xlsx library
    const worksheet = XLSX.utils.json_to_sheet(csvData);
    const csv = XLSX.utils.sheet_to_csv(worksheet);

    return Buffer.from(csv, 'utf-8');
  }

  async downloadTemplate(format: 'csv' | 'xlsx') {
    this.logger.log(`Generating ${format.toUpperCase()} template`);

    const template = [
      {
        rollNumber: '10A-001',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        age: 15,
        dateOfBirth: '2009-01-15',
        registrationNumber: 'REG2024001',
        classId: '10A',
        parentId: '',
        address: '123 Main Street',
        bloodGroup: 'O+',
        gender: 'Male',
      },
    ];

    if (format === 'xlsx') {
      const worksheet = XLSX.utils.json_to_sheet(template);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Students Template');
      return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    } else {
      const worksheet = XLSX.utils.json_to_sheet(template);
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return Buffer.from(csv, 'utf-8');
    }
  }
}
