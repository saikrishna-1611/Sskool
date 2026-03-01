import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client-tenant';

/**
 * TenantPrismaManager
 *
 * Maintains a pool of PrismaClient instances, one per school schema.
 * Each client is scoped to its school's PostgreSQL schema (e.g. school_1).
 *
 * How it works:
 *   1. On first request for a schema, creates a new PrismaClient
 *      with DATABASE_BASE_URL?schema=school_N
 *   2. Caches the client in a Map for subsequent requests
 *   3. On app shutdown, disconnects all clients
 *
 * This ensures:
 *   - School 1's queries NEVER touch school_2.students
 *   - No schoolId filtering needed — schema IS the boundary
 */
@Injectable()
export class TenantPrismaManager implements OnModuleDestroy {
  private clients = new Map<string, PrismaClient>();

  /**
   * Returns (or lazily creates) a PrismaClient for the given schema.
   * @param schemaName  e.g. "school_1"
   */
  getClient(schemaName: string): PrismaClient {
    if (!this.clients.has(schemaName)) {
      const baseUrl = process.env.DATABASE_BASE_URL;
      if (!baseUrl) {
        throw new Error('DATABASE_BASE_URL is not configured');
      }

      const client = new PrismaClient({
        datasources: {
          db: {
            url: `${baseUrl}?schema=${schemaName}`,
          },
        },
      });

      this.clients.set(schemaName, client);
    }

    return this.clients.get(schemaName)!;
  }

  /**
   * Disconnect all tenant clients on app shutdown.
   */
  async onModuleDestroy() {
    const disconnectAll = Array.from(this.clients.values()).map((client) =>
      client.$disconnect(),
    );
    await Promise.all(disconnectAll);
    this.clients.clear();
  }
}
