import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from '../../database/entities/user.entity';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest();

    // Superadmin no requiere companyId
    if (user?.role === UserRole.SUPERADMIN) return true;

    if (!user?.companyId) {
      throw new ForbiddenException(
        'No tiene una empresa asociada para realizar esta operación.',
      );
    }
    return true;
  }
}
