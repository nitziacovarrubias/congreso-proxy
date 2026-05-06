import { NavLink } from "react-router-dom";

export default function SidebarLink({
    to,
    icon,
    label,
    hint,
}: {
    to: string;
    icon: React.ReactNode;
    label: string;
    hint?: string;
}) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) => `navLink ${isActive ? "navLink--active" : ""}`}
        >
            <div className="navLeft">
                <div className="navIcon">{icon}</div>
                <div style={{ minWidth: 0 }}>
                    <div className="navLabel">{label}</div>
                    {hint && <div className="navHint">{hint}</div>}
                </div>
            </div>
            <span style={{ opacity: 0.55 }}>›</span>
        </NavLink>
    );
}
