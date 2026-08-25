import { NavLink } from "react-router-dom";
import "./SidebarLink.css";

export default function SidebarLink({
    to,
    icon,
    label,
}: {
    to: string;
    icon: React.ReactNode;
    label: string;
    hint?: string;
}) {
    return (
        <NavLink
            to={to}
            end={to === "/admin"}
            aria-label={label}
            data-tooltip={label}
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