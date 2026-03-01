import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response, NextFunction } from 'express';

export interface TenantUser {
  userId: number;
  schoolId: number | null; // null for SUPER_ADMIN
  schemaName: string | null; // null for SUPER_ADMIN
  role: string;
}

export interface TenantRequest extends Request {
  user: TenantUser;
}

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly jwtService: JwtService) {}

  use(req: TenantRequest, _res: Response, next: NextFunction) {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      req.user = {
        userId: payload.sub,
        schoolId: payload.schoolId || null,
        schemaName: payload.schemaName || null,
        role: payload.role,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    next();
  }
}
