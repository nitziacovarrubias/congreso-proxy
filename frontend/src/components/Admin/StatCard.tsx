import "./StatCard.css";

export default function StatCard({
    title,
    value,
    subtitle,
    right,
}: {
    title: string;
    value: string;
    subtitle: string;
    right?: React.ReactNode;
}) {
    return (
        <div className="statCard">
            <div className="statCard__header">
                <div className="statCard__title">{title}</div>
                {right}
            </div>
            <div className="statCard__value">{value}</div>
            <div className="statCard__subtitle">{subtitle}</div>
        </div>
    );
}