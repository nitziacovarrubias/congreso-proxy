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
        <div className="card">
            <div className="cardH">
                <div className="cardT">{title}</div>
                {right}
            </div>
            <div className="cardV">{value}</div>
            <div className="cardS">{subtitle}</div>
        </div>
    );
}
