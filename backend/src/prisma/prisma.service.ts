import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client-master';

/**
 * MasterPrismaService
 * Connects to the PUBLIC schema — holds School registry + login accounts.
 * Injected into AuthService and any service needing cross-tenant data.
 */
@Injectable()
export class MasterPrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MasterPrismaService.name);

  constructor() {
    const dbUrl = process.env.DATABASE_URL;
    super({
      datasources: {
        db: {
          url: dbUrl,
        },
      },
      log: ['query', 'error', 'warn'],
    });
    this.logger.log(
      `Initializing MasterPrismaService with URL: ${dbUrl?.replace(/:[^:@]+@/, ':****@')}`,
    );
  }

  async onModuleInit() {
    this.logger.log('Connecting to master database...');
    await this.$connect();
    this.logger.log('Connected to master database successfully');
  }

  async onModuleDestroy() {
    this.logger.log('Disconnecting from master database...');
    await this.$disconnect();
    this.logger.log('Disconnected from master database');
  }
}
