import "./Pill.css";

export default function Pill({ children }: { children: React.ReactNode }) {
    return (
        <span className="pill">
            <span className="pillDot" />
            {children}
        </span>
    );
}