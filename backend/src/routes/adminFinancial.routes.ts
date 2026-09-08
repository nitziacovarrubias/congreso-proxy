import { Router } from "express";
import { requireAdmin, requirePermission } from "../middleware/auth.js";
import { financialSummary, financialWorkbook } from "../services/financial.service.js";
import { sendSuccess } from "../utils/api.js";

export const adminFinancialRouter = Router();
adminFinancialRouter.use(requireAdmin, requirePermission("FINANCIALS_VIEW"));
adminFinancialRouter.get("/", async (_req, res) => sendSuccess(res, await financialSummary()));
adminFinancialRouter.get("/export", async (_req, res) => {
  const buffer = await financialWorkbook();
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="financieros-proxy.xlsx"');
  return res.send(buffer);
});
