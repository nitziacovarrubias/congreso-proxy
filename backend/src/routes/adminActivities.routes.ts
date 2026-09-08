import { Router } from "express";
import { requireAdmin, requirePermission } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { createActivity, listActivities, updateActivity } from "../services/activity.service.js";
import { sendSuccess } from "../utils/api.js";
import { AppError, requiredParam } from "../utils/errors.js";
import { activitySchema } from "../validators/schemas.js";

export const adminActivitiesRouter = Router();
adminActivitiesRouter.use(requireAdmin);

adminActivitiesRouter.get("/", requirePermission("REGISTRATIONS_READ"), async (req, res) => {
  const type = req.query.type === "WORKSHOP" || req.query.type === "VISIT" ? req.query.type : undefined;
  return sendSuccess(res, await listActivities(type, req.query.active !== "true"));
});

adminActivitiesRouter.post("/:type", requirePermission("ACTIVITIES_MANAGE"), requireCsrf, async (req, res) => {
  const type = requiredParam(req.params.type).toUpperCase();
  if (type !== "WORKSHOP" && type !== "VISIT") throw new AppError(400, "INVALID_ACTIVITY_TYPE", "Selecciona taller o visita industrial.");
  const activity = await createActivity({ type, data: activitySchema.parse(req.body), adminId: req.admin!.id, ipAddress: req.ip });
  return sendSuccess(res, activity, "Actividad creada.", 201);
});

adminActivitiesRouter.patch("/:id", requirePermission("ACTIVITIES_MANAGE"), requireCsrf, async (req, res) => {
  const data = activitySchema.partial().parse(req.body);
  return sendSuccess(res, await updateActivity({ id: requiredParam(req.params.id), data, adminId: req.admin!.id, ipAddress: req.ip }), "Actividad actualizada.");
});
