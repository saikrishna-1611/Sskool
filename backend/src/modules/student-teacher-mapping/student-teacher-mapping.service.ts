import {
    Injectable,
    NotFoundException,
    ConflictException,
    BadRequestException,
} from '@nestjs/common';
import { TenantPrismaManager } from '../../prisma/tenant-prisma.manager';
import {
    CreateStudentTeacherMappingDto,
    AssignTeacherToStudentsDto,
    AssignStudentToTeachersDto,
    UpdateStudentTeacherMappingDto,
} from './dto/student-teacher-mapping.dto';

@Injectable()
export class StudentTeacherMappingService {
    constructor(private readonly tenantManager: TenantPrismaManager) {}

    async create(dto: CreateStudentTeacherMappingDto, schemaName: string) {
        const db = this.tenantManager.getClient(schemaName);

        // Verify student exists
        const student = await db.student.findUnique({
            where: { rollNumber: dto.studentRollNumber },
        });
        if (!student) {
            throw new NotFoundException(
                `Student with roll number ${dto.studentRollNumber} not found`,
            );
        }

        // Verify teacher exists
        const teacher = await db.teacher.findUnique({
            where: { teacherId: dto.teacherId },
        });
        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${dto.teacherId} not found`);
        }

        // Check if mapping already exists
        const existing = await db.studentTeacherMapping.findFirst({
            where: {
                studentRollNumber: dto.studentRollNumber,
                teacherId: dto.teacherId,
                subject: dto.subject || null,
            },
        });

        if (existing) {
            throw new ConflictException(
                `Mapping already exists for student ${dto.studentRollNumber} and teacher ${dto.teacherId}`,
            );
        }

        return db.studentTeacherMapping.create({
            data: dto,
            include: {
                student: {
                    select: { rollNumber: true, name: true },
                },
                teacher: {
                    select: { teacherId: true, name: true, subject: true },
                },
            },
        });
    }

    async assignTeacherToStudents(
        dto: AssignTeacherToStudentsDto,
        schemaName: string,
    ) {
        const db = this.tenantManager.getClient(schemaName);

        // Verify teacher exists
        const teacher = await db.teacher.findUnique({
            where: { teacherId: dto.teacherId },
        });
        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${dto.teacherId} not found`);
        }

        // Verify all students exist
        const students = await db.student.findMany({
            where: { rollNumber: { in: dto.studentRollNumbers } },
        });

        if (students.length !== dto.studentRollNumbers.length) {
            const foundRollNumbers = students.map((s) => s.rollNumber);
            const missing = dto.studentRollNumbers.filter(
                (rn) => !foundRollNumbers.includes(rn),
            );
            throw new NotFoundException(
                `Students not found: ${missing.join(', ')}`,
            );
        }

        // Create mappings
        const mappings = dto.studentRollNumbers.map((rollNumber) => ({
            studentRollNumber: rollNumber,
            teacherId: dto.teacherId,
            subject: dto.subject,
            remarks: dto.remarks,
        }));

        // Use createMany for bulk insert (skips duplicates)
        const result = await db.studentTeacherMapping.createMany({
            data: mappings,
            skipDuplicates: true,
        });

        return { created: result.count };
    }

    async assignStudentToTeachers(
        dto: AssignStudentToTeachersDto,
        schemaName: string,
    ) {
        const db = this.tenantManager.getClient(schemaName);

        // Verify student exists
        const student = await db.student.findUnique({
            where: { rollNumber: dto.studentRollNumber },
        });
        if (!student) {
            throw new NotFoundException(
                `Student with roll number ${dto.studentRollNumber} not found`,
            );
        }

        // Verify all teachers exist
        const teachers = await db.teacher.findMany({
            where: { teacherId: { in: dto.teacherIds } },
        });

        if (teachers.length !== dto.teacherIds.length) {
            const foundIds = teachers.map((t) => t.teacherId);
            const missing = dto.teacherIds.filter((id) => !foundIds.includes(id));
            throw new NotFoundException(`Teachers not found: ${missing.join(', ')}`);
        }

        // Create mappings
        const mappings = dto.teacherIds.map((teacherId) => ({
            studentRollNumber: dto.studentRollNumber,
            teacherId: teacherId,
            subject: dto.subject,
            remarks: dto.remarks,
        }));

        const result = await db.studentTeacherMapping.createMany({
            data: mappings,
            skipDuplicates: true,
        });

        return { created: result.count };
    }

    async findByStudent(studentRollNumber: string, schemaName: string) {
        const db = this.tenantManager.getClient(schemaName);

        return db.studentTeacherMapping.findMany({
            where: { studentRollNumber },
            include: {
                teacher: {
                    select: {
                        teacherId: true,
                        name: true,
                        subject: true,
                        email: true,
                        phone: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async findByTeacher(teacherId: string, schemaName: string) {
        const db = this.tenantManager.getClient(schemaName);

        return db.studentTeacherMapping.findMany({
            where: { teacherId },
            include: {
                student: {
                    select: {
                        rollNumber: true,
                        name: true,
                        email: true,
                        phone: true,
                        classId: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: number, schemaName: string) {
        const db = this.tenantManager.getClient(schemaName);

        const mapping = await db.studentTeacherMapping.findUnique({
            where: { id },
            include: {
                student: {
                    select: { rollNumber: true, name: true, classId: true },
                },
                teacher: {
                    select: { teacherId: true, name: true, subject: true },
                },
            },
        });

        if (!mapping) {
            throw new NotFoundException(`Mapping with ID ${id} not found`);
        }

        return mapping;
    }

    async update(
        id: number,
        dto: UpdateStudentTeacherMappingDto,
        schemaName: string,
    ) {
        const db = this.tenantManager.getClient(schemaName);

        const existing = await db.studentTeacherMapping.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new NotFoundException(`Mapping with ID ${id} not found`);
        }

        return db.studentTeacherMapping.update({
            where: { id },
            data: dto,
            include: {
                student: {
                    select: { rollNumber: true, name: true },
                },
                teacher: {
                    select: { teacherId: true, name: true, subject: true },
                },
            },
        });
    }

    async remove(id: number, schemaName: string) {
        const db = this.tenantManager.getClient(schemaName);

        const existing = await db.studentTeacherMapping.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new NotFoundException(`Mapping with ID ${id} not found`);
        }

        return db.studentTeacherMapping.delete({
            where: { id },
        });
    }

    async removeByStudentAndTeacher(
        studentRollNumber: string,
        teacherId: string,
        schemaName: string,
    ) {
        const db = this.tenantManager.getClient(schemaName);

        const result = await db.studentTeacherMapping.deleteMany({
            where: {
                studentRollNumber,
                teacherId,
            },
        });

        if (result.count === 0) {
            throw new NotFoundException(
                `No mappings found for student ${studentRollNumber} and teacher ${teacherId}`,
            );
        }

        return { deleted: result.count };
    }
}
