import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import type {
  Prisma,
  SuperAdmin,
} from '../../../../../generated/prisma/client.js';

@Injectable()
export class SuperAdminsRepository {
  private readonly prismaSuperAdmin: PrismaService['superAdmin'];

  constructor(private readonly prisma: PrismaService) {
    this.prismaSuperAdmin = prisma.superAdmin;
  }

  async findByEmail(email: string): Promise<SuperAdmin | null> {
    return this.prismaSuperAdmin.findUnique({ where: { email } });
  }

  async findById(id: number): Promise<SuperAdmin | null> {
    return this.prismaSuperAdmin.findUnique({ where: { id } });
  }

  async create(data: Prisma.SuperAdminCreateInput): Promise<SuperAdmin> {
    return this.prismaSuperAdmin.create({ data });
  }
}
