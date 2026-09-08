import { NavLink } from "react-router-dom";
import "./SidebarLink.css";

export default function SidebarLink({
    to,
    icon,
    label,
    onClick,
    locked = false,
    onLocked,
}: {
    to: string;
    icon: React.ReactNode;
    label: string;
    hint?: string;
    onClick?: () => void;
    locked?: boolean;
    onLocked?: () => void;
}) {
    if (locked) return <button type="button" aria-label={`${label}, acceso restringido`} data-tooltip={`${label} · Restringido`} onClick={onLocked} className="navLink navLink--locked"><div className="navLeft"><div className="navIcon">{icon}</div><div className="navText"><div className="navLabel">{label}</div></div></div><span className="navLock">×</span></button>;
    return (
        <NavLink
            to={to}
            end={to === "/admin"}
            aria-label={label}
            data-tooltip={label}
            onClick={onClick}
            className={({ isActive }) =>
                `navLink ${isActive ? "navLink--active" : ""}`
            }
        >
            <div className="navLeft">
                <div className="navIcon">{icon}</div>

                <div className="navText">
                    <div className="navLabel">{label}</div>
                </div>
            </div>
        </NavLink>
    );
}
