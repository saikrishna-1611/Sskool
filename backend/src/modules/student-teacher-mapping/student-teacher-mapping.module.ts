import { Module } from '@nestjs/common';
import { StudentTeacherMappingController } from './student-teacher-mapping.controller';
import { StudentTeacherMappingService } from './student-teacher-mapping.service';

@Module({
    controllers: [StudentTeacherMappingController],
    providers: [StudentTeacherMappingService],
    exports: [StudentTeacherMappingService],
})
export class StudentTeacherMappingModule {}
