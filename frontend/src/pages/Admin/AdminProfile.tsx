import {
  HiOutlineIdentification,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineUserCircle,
} from "react-icons/hi";

import { useAuth } from "../../context/AuthContext";
import "./AdminProfile.css";

const roleLabels = {
  SUPER_ADMIN: "Administrador general",
  PAYMENT_OPERATOR: "Operador de pagos",
  ATTENDANCE_OPERATOR: "Operador de asistencias",
} as const;

export default function AdminProfile() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="adminPage adminProfile">
      <section className="profile">
        <header className="profile__header">
          <div className="profile__avatar">
            <HiOutlineUserCircle />
          </div>

          <div className="profile__identity">
            <h2>{user.fullName}</h2>
            <p>{roleLabels[user.role]}</p>
          </div>
        </header>

        <div className="profile__details">
          <div className="profileDetail">
            <HiOutlineIdentification />

            <div>
              <span>Usuario</span>
              <b>{user.username}</b>
            </div>
          </div>

          {user.email && (
            <div className="profileDetail">
              <HiOutlineMail />

              <div>
                <span>Correo</span>
                <b>{user.email}</b>
              </div>
            </div>
          )}

          <div className="profileDetail">
            <HiOutlinePhone />

            <div>
              <span>Teléfono</span>
              <b>{user.phone || "Sin asignar"}</b>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}