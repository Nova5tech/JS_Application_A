import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { UserProfileDto } from '@quarrybooks/shared';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly jwtSecret: string;

  constructor() {
    this.jwtSecret =
      process.env.JWT_SECRET || 'super_secret_dev_key_must_be_changed_in_prod_min_32_chars';
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader) {
      throw new UnauthorizedException('Authentication token missing');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new UnauthorizedException('Invalid authorization format. Expected Bearer token');
    }

    const token = parts[1];

    try {
      const decoded = jwt.verify(token, this.jwtSecret) as UserProfileDto;
      request.user = decoded;
      return true;
    } catch (err) {
      throw new UnauthorizedException('Invalid or expired authentication session');
    }
  }
}
