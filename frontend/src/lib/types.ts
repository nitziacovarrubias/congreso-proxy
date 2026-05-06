export type Role = "ADMIN" | "STAFF";
export type PackageTier = "MEGABYTE" | "GIGABYTE" | "TERABYTE" | "PETABYTE";
export type ParticipantType = "GENERAL" | "ITH_STUDENT";

export type Participant = {
    id: number;
    fullName: string;
    email: string;
    type: ParticipantType;
    controlNumber?: string | null;
    semester?: number | null;
    career?: string | null;
    createdAt?: string;
};

export type Ticket = {
    id: number;
    folio: string;
    qrToken: string;
    package: PackageTier;
    isActive: boolean;
    participantId: number;
};

export type CareerValue =
    | "ING_SISTEMAS_COMPUTACIONALES"
    | "ING_INFORMATICA"
    | "ING_AERONAUTICA"
    | "ING_BIOMEDICA"
    | "ING_ELECTRICA"
    | "ING_ELECTRONICA"
    | "ING_EN_GESTION_EMPRESARIAL"
    | "ING_INDUSTRIAL"
    | "ING_MECANICA"
    | "ING_MECATRONICA"
    | "LIC_EN_ADMINISTRACION"
    | "ING_INDUSTRIAL_100_INGLES";
