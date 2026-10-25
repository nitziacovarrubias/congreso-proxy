export type AdminRole = "SUPER_ADMIN" | "PAYMENT_OPERATOR" | "ATTENDANCE_OPERATOR";
export type Permission = "PROFILE_READ" | "REGISTRATIONS_READ" | "REGISTRATIONS_WRITE" | "PAYMENTS_WRITE" | "ATTENDANCE_MANAGE" | "SCANNER_USE" | "ACTIVITIES_MANAGE" | "FINANCIALS_VIEW" | "SETTINGS_MANAGE" | "BADGES_MANAGE" | "USERS_MANAGE";
export type AcademicLevel = "HIGH_SCHOOL" | "UNIVERSITY" | "NOT_APPLICABLE";
export type RegistrationStatus = "PENDING_CONTACT" | "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED" | "REJECTED";
export type FinancialStatus = "UNPAID" | "PARTIAL" | "PAID";
export type PaymentStatus = "PENDING" | "REPORTED" | "CONFIRMED" | "REJECTED" | "REFUNDED";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "OTHER";
export type PaymentKind = "PAYMENT" | "VOID" | "REFUND";
export type BadgeStyle = "PINK" | "PURPLE" | "BLUE" | "GREEN";
export type ShirtSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";
export type ActivityType = "WORKSHOP" | "VISIT";
export type AttendanceType = "EVENT" | "WORKSHOP" | "VISIT";
export type ProtectedAction = "EDIT_REGISTRATION" | "CANCEL_REGISTRATION" | "DELETE_REGISTRATION" | "PAYMENT_OVERRIDE" | "RECORD_PAYMENT" | "VOID_PAYMENT" | "CANCEL_RESERVATION" | "REVOKE_BADGE" | "REGENERATE_BADGE" | "MANAGE_USER_PERMISSIONS" | "DELETE_ATTENDANCE_SESSION";

export type AdminUser = { id: string; username: string; email?: string | null; fullName: string; phone?: string | null; role: AdminRole; extraPermissions: Permission[]; permissions: Permission[] };
export type ManagedAdminUser = AdminUser & { isActive: boolean; lastLoginAt?: string | null; basePermissions: Permission[] };
export type AdminUsersResponse = { users: ManagedAdminUser[]; assignablePermissions: Permission[] };
export type EventInfo = { id: string; name: string; edition: string; description?: string | null; startDate: string; endDate: string; location: string; timezone: string; registrationOpen: boolean };
export type PublicPackage = { id: string; name: string; slug: string; description?: string | null; price: number; currency: string; color: string; displayOrder: number };
export type RegistrationFormData = { packageId: string; firstName: string; lastName: string; secondLastName?: string | null; email: string; phone: string; isStudent: boolean; academicLevel: AcademicLevel; isITHStudent: boolean; controlNumber?: string | null; institutionName?: string | null; career?: string | null; nss?: string | null; semester?: number | null; privacyConsent: true; website?: string };
export type PublicRegistrationReceipt = { folio: string; status: RegistrationStatus; package: string; createdAt: string };
export type RegistrationSuccess = PublicRegistrationReceipt & { idempotent: boolean; registrationToken: string };
export type PackageBrief = { id: string; name: string; slug: string; color: string };
export type BadgeBrief = { id: string; status: "ACTIVE" | "REVOKED"; style: BadgeStyle; generatedAt: string };
export type Activity = { id: string; type: ActivityType; name: string; location?: string | null; capacity: number; startsAt?: string | null; endsAt?: string | null; isActive: boolean; displayOrder: number; assignedCount?: number; _count?: { workshopRegistrations: number; visitRegistrations: number; attendanceSessions: number } };
export type OperatorBrief = { id: string; username: string; email?: string | null; fullName: string; phone?: string | null };
export type Payment = { id: string; amount: string | number; currency: string; method: PaymentMethod; status: PaymentStatus; kind: PaymentKind; reversesPaymentId?: string | null; reversalReason?: string | null; voidedAt?: string | null; confirmedAt?: string | null; createdAt: string; confirmedByAdmin?: OperatorBrief | null; voidedByAdmin?: OperatorBrief | null };
export type RegistrationRow = {
  id: string; folio: string; firstName: string; lastName: string; secondLastName?: string | null; email?: string | null; phone: string;
  status: RegistrationStatus; financialStatus: FinancialStatus; amountPaid: string | number; source: "PUBLIC_FORM" | "ADMIN";
  packageId: string; packageNameSnapshot: string; packagePriceSnapshot: string | number; institutionName?: string | null; controlNumber?: string | null; createdAt: string;
  nss?: string | null; shirtSize?: ShirtSize | null;
  package: PackageBrief; badgeStyle: BadgeStyle; badge?: BadgeBrief | null; payments: Payment[]; paymentOwner?: OperatorBrief | null;
  workshopId?: string | null; visitId?: string | null; workshop?: Activity | null; visit?: Activity | null; _count: { attendanceRecords: number };
};
export type AttendanceHistory = { id: string; scannedAt: string; source: "QR_CAMERA" | "MANUAL"; attendanceSession: AttendanceSession };
export type RegistrationDetail = RegistrationRow & { isStudent: boolean; academicLevel: AcademicLevel; isITHStudent: boolean; career?: string | null; semester?: number | null; notes?: string | null; confirmedAt?: string | null; attendanceRecords: AttendanceHistory[]; audit: Array<{ id: string; action: string; metadata?: unknown; createdAt: string; admin?: { username: string; email?: string | null; fullName: string } | null }> };
export type Pagination = { page: number; pageSize: number; total: number; totalPages: number };
export type AttendanceSession = { id: string; name: string; description?: string | null; type: AttendanceType; activityId?: string | null; activity?: Activity | null; responsibleName: string; status: "OPEN" | "CLOSED"; startedAt: string; endedAt?: string | null; _count?: { records: number }; createdByAdmin?: { username: string; email?: string | null; fullName: string } };
export type AttendanceSessionInput = { name: string; description?: string | null; type: AttendanceType; activityId?: string | null; responsibleName: string; startedAt?: string };
export type AttendanceParticipant = { id: string; folio: string; fullName: string; package: string; alreadyRegistered: boolean };
export type AttendanceRecord = {
  id: string; scannedAt: string; source: "QR_CAMERA" | "MANUAL";
  registration: { folio: string; firstName: string; lastName: string; secondLastName?: string | null; packageNameSnapshot: string };
  scannedByAdmin?: { fullName: string; email?: string | null } | null;
};
export type AttendanceScanInput =
  { source: "QR_CAMERA" | "MANUAL"; qrToken: string; folio?: never; registrationId?: never } |
  { source: "MANUAL"; folio: string; qrToken?: never; registrationId?: never } |
  { source: "MANUAL"; registrationId: string; qrToken?: never; folio?: never };
export type AttendanceScanResult = { status: "REGISTERED" | "ALREADY_REGISTERED"; participant: { id: string; folio: string; fullName: string; package: string }; scannedAt: string; session: AttendanceSession };
export type PackageRegistrationSummary = { packageId: string; name: string; slug: string; color: string; registered: number; partial: number; paid: number };
export type FinancialSummary = {
  totals: { partialCount: number; paidCount: number; adjustmentCount: number; received: number; adjustments: number; net: number };
  daily: Array<{ day: string; partialCount: number; paidCount: number; adjustmentCount: number; received: number; adjustments: number; net: number }>;
  operators: Array<{ operatorId: string; operator: string; partialCount: number; paidCount: number; adjustmentCount: number; received: number; adjustments: number; net: number }>;
  movements: Array<{ id: string; day: string; occurredAt: string; amount: number; kind: PaymentKind; movementType: string; folio: string; participant: string; package: string; operator: string; reason?: string | null }>;
};
export type CareerValue = string;
