import { Module } from '@nestjs/common';
import { StudentClassMappingController } from './student-class-mapping.controller';
import { StudentClassMappingService } from './student-class-mapping.service';

@Module({
  controllers: [StudentClassMappingController],
  providers: [StudentClassMappingService],
  exports: [StudentClassMappingService],
})
export class StudentClassMappingModule {}
