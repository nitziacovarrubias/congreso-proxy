import { HiOutlineIdentification, HiOutlineMail, HiOutlinePhone, HiOutlineShieldCheck, HiOutlineUserCircle } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import "./AdminProfile.css";

const roleLabels = { SUPER_ADMIN: "Administrador general", PAYMENT_OPERATOR: "Operador de venta de carnets", ATTENDANCE_OPERATOR: "Operador de asistencias" } as const;

export default function AdminProfile() {
  const { user } = useAuth();
  if (!user) return null;
  return <div className="adminPage adminProfile"><section className="adminPanel profileCard">
    <div className="profileCard__avatar"><HiOutlineUserCircle /></div>
    <div className="profileCard__identity"><span>CUENTA DE STAFF</span><h2>{user.fullName}</h2><p>{roleLabels[user.role]}</p></div>
    <div className="profileCard__details">
      <div><HiOutlineIdentification /><span>Usuario</span><b>{user.username}</b></div>
      {user.email && <div><HiOutlineMail /><span>Correo</span><b>{user.email}</b></div>}
      <div><HiOutlinePhone /><span>Teléfono de contacto</span><b>{user.phone || "Sin teléfono asignado"}</b></div>
      <div><HiOutlineShieldCheck /><span>Nivel de acceso</span><b>{roleLabels[user.role]}</b></div>
    </div>
  </section></div>;
}
