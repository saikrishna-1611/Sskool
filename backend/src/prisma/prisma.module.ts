import { Global, Module } from '@nestjs/common';
import { MasterPrismaService } from './prisma.service';
import { TenantPrismaManager } from './tenant-prisma.manager';

/**
 * Global PrismaModule — available everywhere without re-importing.
 * Exports:
 *   MasterPrismaService → for auth, school registry
 *   TenantPrismaManager → for all tenant-scoped CRUD
 */
@Global()
@Module({
  providers: [MasterPrismaService, TenantPrismaManager],
  exports: [MasterPrismaService, TenantPrismaManager],
})
export class PrismaModule {}
