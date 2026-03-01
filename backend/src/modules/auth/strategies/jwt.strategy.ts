import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

interface JwtPayload {
  sub: number;
  schoolId: number;
  schemaName: string; // ← NEW: points to the school's PostgreSQL schema
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'default_secret',
    });
  }

  async validate(payload: JwtPayload) {
    // This object is attached to req.user by Passport
    return {
      userId: payload.sub,
      schoolId: payload.schoolId,
      schemaName: payload.schemaName, // ← carries the schema name on every request
      role: payload.role,
    };
  }
}
