import { Router } from "express";
import { requireAdmin, requirePermission } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { listAdminUsers, updateAdminUserPermissions } from "../services/adminUser.service.js";
import { sendSuccess } from "../utils/api.js";
import { requiredParam } from "../utils/errors.js";
import { adminUserPermissionsSchema } from "../validators/schemas.js";

export const adminUsersRouter = Router();

adminUsersRouter.use(requireAdmin, requirePermission("USERS_MANAGE"));

adminUsersRouter.get("/", async (_req, res) => {
    return sendSuccess(res, await listAdminUsers());
});

adminUsersRouter.patch("/:id/permissions", requireCsrf, async (req, res) => {
    const data = adminUserPermissionsSchema.parse(req.body);
    const result = await updateAdminUserPermissions({
        id: requiredParam(req.params.id),
        extraPermissions: data.extraPermissions,
        adminId: req.admin!.id,
        authorization: req.header("x-action-authorization"),
        ipAddress: req.ip,
    });
    return sendSuccess(res, result, "Permisos actualizados.");
});
