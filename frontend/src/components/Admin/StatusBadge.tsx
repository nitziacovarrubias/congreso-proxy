import "./StatusBadge.css";

export default function StatusBadge({ paid }: { paid: boolean }) {
    return (
        <span className={`statusBadge statusBadge--${paid ? "paid" : "unpaid"}`}>
            {paid ? "PAGADO" : "NO PAGADO"}
        </span>
    );
}
