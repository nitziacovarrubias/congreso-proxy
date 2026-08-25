import type { PaymentStatus, RegistrationStatus } from "../../lib/types";
import "./StatusBadge.css";

const labels: Record<RegistrationStatus | PaymentStatus, string> = {
    PENDING_CONTACT: "Por contactar",
    PAYMENT_PENDING: "Pago pendiente",
    PAYMENT_REVIEW: "Pago en revisión",
    CONFIRMED: "Confirmado",
    CANCELLED: "Cancelado",
    REJECTED: "Rechazado",
    PENDING: "Pendiente",
    REPORTED: "Reportado",
    REFUNDED: "Reembolsado",
};

export default function StatusBadge({ status }: { status: RegistrationStatus | PaymentStatus }) {
    const className = status === "CONFIRMED" ? "confirmed" : status === "CANCELLED" ? "cancelled" : status === "REJECTED" || status === "REFUNDED" ? "rejected" : status === "PAYMENT_REVIEW" || status === "REPORTED" ? "review" : "pending";
    return <span className={`statusBadge statusBadge--${className}`}>{labels[status]}</span>;
}