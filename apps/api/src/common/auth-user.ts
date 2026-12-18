// apps/api/src/common/auth-user.ts
import { Role } from '@prisma/client';

export interface AuthUser {
  id: string;
  role: Role;
  agencyId: string | null;
}
