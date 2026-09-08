import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

export type AdminToken = JwtPayload & {
  sub: string;
  role: "SUPER_ADMIN" | "PAYMENT_OPERATOR" | "ATTENDANCE_OPERATOR";
  type: "admin";
};

export function signAdminToken(payload: Omit<AdminToken, keyof JwtPayload>) {
  const options: SignOptions = { expiresIn: "8h", issuer: "congreso-proxy", audience: "proxy-admin" };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAdminToken(token: string) {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: "congreso-proxy",
    audience: "proxy-admin",
  });

  if (typeof decoded === "string" || decoded.type !== "admin" || !decoded.sub) {
    throw new Error("Token administrativo inválido");
  }

  return decoded as AdminToken;
}
