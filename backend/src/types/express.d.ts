import type { AdminPermission, AdminRole } from "@prisma/client";
import type { Permission } from "../auth/permissions.js";

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      admin?: {
        id: string;
        username: string;
        email: string | null;
        fullName: string;
        phone: string | null;
        role: AdminRole;
        extraPermissions: AdminPermission[];
        permissions: Permission[];
      };
    }
  }
}

export {};
