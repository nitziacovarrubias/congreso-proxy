export type AdminRole = "ADMIN" | "SUPER_ADMIN";
export type AcademicLevel = "HIGH_SCHOOL" | "UNIVERSITY" | "NOT_APPLICABLE";
export type RegistrationStatus =
    | "PENDING_CONTACT"
    | "PAYMENT_PENDING"
    | "PAYMENT_REVIEW"
    | "CONFIRMED"
    | "CANCELLED"
    | "REJECTED";
export type PaymentStatus = "PENDING" | "REPORTED" | "CONFIRMED" | "REJECTED" | "REFUNDED";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "OTHER";
export type ProtectedAction =
    | "EDIT_REGISTRATION"
    | "CANCEL_REGISTRATION"
    | "DELETE_REGISTRATION"
    | "PAYMENT_OVERRIDE"
    | "REVOKE_BADGE"
    | "REGENERATE_BADGE";

export type AdminUser = { id: string; email: string; role: AdminRole };

export type EventInfo = {
    id: string;
    name: string;
    edition: string;
    description?: string | null;
    startDate: string;
    endDate: string;
    location: string;
    timezone: string;
    registrationOpen: boolean;
};

export type PublicPackage = {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    price: number;
    currency: string;
    color: string;
    displayOrder: number;
};

export type RegistrationFormData = {
    packageId: string;
    firstName: string;
    lastName: string;
    secondLastName?: string | null;
    email: string;
    phone: string;
    isStudent: boolean;
    academicLevel: AcademicLevel;
    isITHStudent: boolean;
    controlNumber?: string | null;
    institutionName?: string | null;
    career?: string | null;
    semester?: number | null;
    privacyConsent: true;
    whatsappConsent: true;
    website?: string;
};

export type RegistrationSuccess = {
    folio: string;
    status: RegistrationStatus;
    idempotent: boolean;
    whatsapp: {
        mode: "LINK" | "CLOUD_API";
        status: "LINK_READY" | "SENT" | "FAILED";
        link: string | null;
    };
};

export type PackageBrief = { id: string; name: string; slug: string; color: string };
export type BadgeBrief = { id: string; status: "ACTIVE" | "REVOKED"; generatedAt: string };
export type Payment = {
    id: string;
    amount: string | number;
    currency: string;
    method: PaymentMethod;
    status: PaymentStatus;
    reference?: string | null;
    notes?: string | null;
    confirmedAt?: string | null;
    createdAt: string;
};

export type RegistrationRow = {
    id: string;
    folio: string;
    firstName: string;
    lastName: string;
    secondLastName?: string | null;
    email?: string | null;
    phone: string;
    status: RegistrationStatus;
    source: "PUBLIC_FORM" | "ADMIN";
    packageNameSnapshot: string;
    packagePriceSnapshot: string | number;
    institutionName?: string | null;
    controlNumber?: string | null;
    createdAt: string;
    package: PackageBrief;
    badge?: BadgeBrief | null;
    payments: Payment[];
    _count: { attendanceRecords: number };
};

export type AttendanceHistory = {
    id: string;
    scannedAt: string;
    source: "QR_CAMERA" | "MANUAL";
    attendanceSession: {
        id: string;
        name: string;
        startedAt: string;
        endedAt?: string | null;
        status: "OPEN" | "CLOSED";
    };
};

export type RegistrationDetail = RegistrationRow & {
    isStudent: boolean;
    academicLevel: AcademicLevel;
    isITHStudent: boolean;
    career?: string | null;
    semester?: number | null;
    notes?: string | null;
    confirmedAt?: string | null;
    attendanceRecords: AttendanceHistory[];
    audit: Array<{ id: string; action: string; metadata?: unknown; createdAt: string; admin?: { email: string } | null }>;
    whatsappDeliveries: Array<{ id: string; status: string; providerMode: string; attemptedAt: string }>;
};

export type Pagination = { page: number; pageSize: number; total: number; totalPages: number };

export type AttendanceSession = {
    id: string;
    name: string;
    description?: string | null;
    status: "OPEN" | "CLOSED";
    startedAt: string;
    endedAt?: string | null;
    _count?: { records: number };
    createdByAdmin?: { email: string };
};

export type AttendanceScanResult = {
    status: "REGISTERED" | "ALREADY_REGISTERED";
    participant: { id: string; folio: string; fullName: string; package: string };
    scannedAt: string;
    session: AttendanceSession;
};

export type DashboardSummary = {
    totalRegistrations: number;
    pendingContact: number;
    paymentPending: number;
    confirmed: number;
    badges: number;
    attendanceRecords: number;
    openSession?: AttendanceSession | null;
    packageDistribution: Array<{ packageId: string; name: string; color: string; count: number }>;
};

export type CareerValue = string;