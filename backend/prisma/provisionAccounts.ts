import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, type AdminPermission, type AdminRole, type Prisma } from "@prisma/client";

const prisma = new PrismaClient();

type AccountDefinition = {
  username: string;
  email?: string;
  password?: string;
  fullName: string;
  phone?: string;
  role: AdminRole;
  extraPermissions?: AdminPermission[];
  label: string;
};

const eventOperatorPermissions: AdminPermission[] = ["ATTENDANCE_MANAGE", "SCANNER_USE", "BADGES_MANAGE"];

const salesStaff = [
  { username: "23330557", fullName: "DAMASO MORENO CASTILLO", phone: "+526371393770" },
  { username: "C23331086", fullName: "HANNAH VALERIA RIVAS CHAY", phone: "+526333503540", extraPermissions: eventOperatorPermissions },
  { username: "23330543", fullName: "DIEGO FERNANDO MEJÍA VILLARREAL", phone: "+526624181459", extraPermissions: eventOperatorPermissions },
  { username: "24330536", fullName: "LEXY NEOLI SALOMÓN GUERRERO", phone: "+526624095903" },
  { username: "24330515", fullName: "SARA ALEJANDRA PEÑUNURI FERNÁNDEZ", phone: "+526628934384", extraPermissions: eventOperatorPermissions },
  { username: "23330515", fullName: "JORGE GOITIA MIRANDA", phone: "+526624032031" },
  { username: "22330388", fullName: "ANDREA MARIA ARCE QUINTERO", phone: "+526673613817" },
  { username: "23330467", fullName: "RUBEN ANAYA MONTOYA" },
] as const;

const adminEmail = (process.env.ADMIN_SEED_EMAIL || "admin@proxy.com").trim().toLowerCase();
const attendanceEmail = process.env.ATTENDANCE_OPERATOR_EMAIL?.trim().toLowerCase();
const salesPassword = process.env.PAYMENT_OPERATORS_PASSWORD;

const accounts: AccountDefinition[] = [
  {
    label: "Administrador general",
    username: adminEmail,
    email: adminEmail,
    password: process.env.ADMIN_SEED_PASSWORD,
    fullName: process.env.ADMIN_SEED_FULL_NAME || "DALIA GABRIELA SOUFFLEE GONZÁLEZ",
    phone: process.env.ADMIN_SEED_PHONE || "+526623489494",
    role: "SUPER_ADMIN",
  },
  ...salesStaff.map((operator) => ({
    label: `Operador de venta ${operator.username}`,
    username: operator.username,
    password: salesPassword,
    fullName: operator.fullName,
    phone: "phone" in operator ? operator.phone : undefined,
    role: "PAYMENT_OPERATOR" as const,
    extraPermissions: "extraPermissions" in operator ? [...operator.extraPermissions] : undefined,
  })),
  {
    label: "Operador de asistencias",
    username: attendanceEmail || "",
    email: attendanceEmail,
    password: process.env.ATTENDANCE_OPERATOR_PASSWORD,
    fullName: process.env.ATTENDANCE_OPERATOR_FULL_NAME || "ASISTENCIAS CONGRESO PROXY 2026",
    role: "ATTENDANCE_OPERATOR",
  },
];

async function provisionAccount(account: AccountDefinition) {
  const username = account.username.trim();
  const email = account.email?.trim().toLowerCase() || null;
  const fullName = account.fullName.trim();
  if (!username || !fullName) throw new Error(`Faltan usuario o nombre para ${account.label}.`);

  const identities: Prisma.AdminUserWhereInput[] = [{ username }];
  if (email) identities.push({ email });
  const existing = await prisma.adminUser.findFirst({ where: { OR: identities } });

  if (!existing && (!account.password || account.password.length < 10)) {
    throw new Error(`Define una contraseña de al menos 10 caracteres para ${account.label}.`);
  }

  const passwordHash = account.password ? await bcrypt.hash(account.password, 12) : undefined;
  const data = {
    username,
    email,
    fullName,
    phone: account.phone?.trim() || null,
    role: account.role,
    isActive: true,
    ...(passwordHash ? { passwordHash } : {}),
  };

  const select = { id: true, username: true, email: true, fullName: true, phone: true, role: true };
  if (existing) return prisma.adminUser.update({ where: { id: existing.id }, data, select });
  return prisma.adminUser.create({
    data: { ...data, passwordHash: passwordHash!, extraPermissions: account.extraPermissions ?? [] },
    select,
  });
}

async function main() {
  const event = await prisma.event.findFirst({ where: { isActive: true }, orderBy: { startDate: "desc" } });
  if (!event) throw new Error("No existe un evento activo. Ejecuta el seed inicial antes de provisionar cuentas.");

  const workshops = ["Storytelling", "Visión por computadora", "Sistemas distribuidos", "React básico + bonus de IA", "Ethical Hacking"];
  const visits: Array<[string, number]> = [["Interlogic", 30], ["Coforge", 30], ["Aviada", 30], ["Intugo", 30], ["Pinnacle Aerospace", 25], ["Compuproveedores", 35]];
  for (const [index, name] of workshops.entries()) {
    await prisma.activity.upsert({ where: { eventId_type_name: { eventId: event.id, type: "WORKSHOP", name } }, update: {}, create: { eventId: event.id, type: "WORKSHOP", name, capacity: 35, displayOrder: index + 1 } });
  }
  for (const [index, [name, capacity]] of visits.entries()) {
    await prisma.activity.upsert({ where: { eventId_type_name: { eventId: event.id, type: "VISIT", name } }, update: {}, create: { eventId: event.id, type: "VISIT", name, capacity, displayOrder: index + 1 } });
  }

  const provisioned = [];
  for (const account of accounts) provisioned.push(await provisionAccount(account));

  const activeSalesUsernames = salesStaff.map((operator) => operator.username);
  const deactivated = await prisma.adminUser.updateMany({
    where: {
      role: "PAYMENT_OPERATOR",
      isActive: true,
      username: { notIn: activeSalesUsernames },
    },
    data: { isActive: false },
  });

  console.log(JSON.stringify({ accounts: provisioned, deactivatedPreviousOperators: deactivated.count, activities: workshops.length + visits.length }, null, 2));
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
