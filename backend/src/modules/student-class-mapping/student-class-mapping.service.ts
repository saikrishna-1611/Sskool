import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { TenantPrismaManager } from '../../prisma/tenant-prisma.manager';
import {
  CreateStudentClassMappingDto,
  UpdateStudentClassMappingDto,
  TransferStudentDto,
} from './dto/student-class-mapping.dto';

@Injectable()
export class StudentClassMappingService {
  private readonly logger = new Logger(StudentClassMappingService.name);

  constructor(private readonly tenantManager: TenantPrismaManager) {}

  async assignStudentToClass(
    dto: CreateStudentClassMappingDto,
    schemaName: string,
  ) {
    this.logger.log(
      `Assigning student ${dto.studentRollNumber} to class ${dto.classId}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    // Check if student exists
    const student = await prisma.student.findUnique({
      where: { rollNumber: dto.studentRollNumber },
    });

    if (!student) {
      throw new NotFoundException(
        `Student with roll number ${dto.studentRollNumber} not found`,
      );
    }

    // Check if class exists
    const classData = await prisma.class.findUnique({
      where: { classId: dto.classId },
    });

    if (!classData) {
      throw new NotFoundException(`Class with ID ${dto.classId} not found`);
    }

    // Check if student is already assigned to a class
    const existing = await prisma.studentClassMapping.findUnique({
      where: { studentRollNumber: dto.studentRollNumber },
    });

    if (existing && existing.status === 'active') {
      throw new ConflictException(
        `Student is already assigned to class ${existing.classId}. Transfer the student first.`,
      );
    }

    // Create or update mapping
    const mapping = await prisma.studentClassMapping.upsert({
      where: { studentRollNumber: dto.studentRollNumber },
      create: {
        ...dto,
        status: dto.status || 'active',
      },
      update: {
        classId: dto.classId,
        status: dto.status || 'active',
        remarks: dto.remarks,
      },
      include: {
        student: true,
        class: true,
      },
    });

    // Update student's classId
    await prisma.student.update({
      where: { rollNumber: dto.studentRollNumber },
      data: { classId: dto.classId },
    });

    this.logger.log(
      `Student ${dto.studentRollNumber} assigned to class ${dto.classId}`,
    );
    return mapping;
  }

  async bulkAssignStudents(
    studentRollNumbers: string[],
    classId: string,
    schemaName: string,
  ) {
    this.logger.log(
      `Bulk assigning ${studentRollNumbers.length} students to class ${classId}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    // Check if class exists
    const classData = await prisma.class.findUnique({
      where: { classId },
    });

    if (!classData) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    const results = {
      success: [] as any[],
      failed: [] as any[],
    };

    for (const rollNumber of studentRollNumbers) {
      try {
        const mapping = await this.assignStudentToClass(
          { studentRollNumber: rollNumber, classId },
          schemaName,
        );
        results.success.push(mapping);
      } catch (error) {
        results.failed.push({
          rollNumber,
          error: error.message,
        });
      }
    }

    this.logger.log(
      `Bulk assign completed: ${results.success.length} success, ${results.failed.length} failed`,
    );

    return results;
  }

  async transferStudent(
    rollNumber: string,
    dto: TransferStudentDto,
    schemaName: string,
  ) {
    this.logger.log(
      `Transferring student ${rollNumber} to class ${dto.newClassId}`,
    );
    const prisma = this.tenantManager.getClient(schemaName);

    // Get current mapping
    const currentMapping = await prisma.studentClassMapping.findUnique({
      where: { studentRollNumber: rollNumber },
    });

    if (!currentMapping) {
      throw new NotFoundException(
        `Student ${rollNumber} is not assigned to any class`,
      );
    }

    // Check if new class exists
    const newClass = await prisma.class.findUnique({
      where: { classId: dto.newClassId },
    });

    if (!newClass) {
      throw new NotFoundException(`Class with ID ${dto.newClassId} not found`);
    }

    // Update mapping
    const mapping = await prisma.studentClassMapping.update({
      where: { studentRollNumber: rollNumber },
      data: {
        classId: dto.newClassId,
        status: 'active',
        remarks: dto.remarks || `Transferred from ${currentMapping.classId}`,
      },
      include: {
        student: true,
        class: true,
      },
    });

    // Update student's classId
    await prisma.student.update({
      where: { rollNumber },
      data: { classId: dto.newClassId },
    });

    this.logger.log(
      `Student ${rollNumber} transferred to class ${dto.newClassId}`,
    );
    return mapping;
  }

  async getStudentsByClass(classId: string, schemaName: string) {
    this.logger.log(`Fetching students for class ${classId}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const mappings = await prisma.studentClassMapping.findMany({
      where: {
        classId,
        status: 'active',
      },
      include: {
        student: true,
      },
      orderBy: {
        student: {
          rollNumber: 'asc',
        },
      },
    });

    return mappings;
  }

  async getClassByStudent(rollNumber: string, schemaName: string) {
    this.logger.log(`Fetching class for student ${rollNumber}`);
    const prisma = this.tenantManager.getClient(schemaName);

    const mapping = await prisma.studentClassMapping.findUnique({
      where: { studentRollNumber: rollNumber },
      include: {
        class: true,
        student: true,
      },
    });

    if (!mapping) {
      throw new NotFoundException(
        `Student ${rollNumber} is not assigned to any class`,
      );
    }

    return mapping;
  }

  async removeStudentFromClass(rollNumber: string, schemaName: string) {
    this.logger.log(`Removing student ${rollNumber} from class`);
    const prisma = this.tenantManager.getClient(schemaName);

    const mapping = await prisma.studentClassMapping.findUnique({
      where: { studentRollNumber: rollNumber },
    });

    if (!mapping) {
      throw new NotFoundException(
        `Student ${rollNumber} is not assigned to any class`,
      );
    }

    // Update mapping status to dropped
    await prisma.studentClassMapping.update({
      where: { studentRollNumber: rollNumber },
      data: { status: 'dropped' },
    });

    // Remove classId from student
    await prisma.student.update({
      where: { rollNumber },
      data: { classId: null },
    });

    this.logger.log(`Student ${rollNumber} removed from class`);
    return { message: 'Student removed from class successfully' };
  }
}
