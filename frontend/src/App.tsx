import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import PermissionRoute from "./components/PermissionRoute";

const Landing = lazy(() => import("./pages/Landing"));
const RegistrationPage = lazy(() => import("./pages/Registration/RegistrationPage"));
const LegalPage = lazy(() => import("./pages/LegalPage"));
const LoginPage = lazy(() => import("./pages/LoginPage/LoginPage"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const AdminParticipants = lazy(() => import("./pages/Admin/AdminParticipants"));
const AdminParticipantNew = lazy(() => import("./pages/Admin/AdminParticipantNew"));
const AdminSessions = lazy(() => import("./pages/Admin/AdminSessions"));
const AdminScanner = lazy(() => import("./pages/Admin/AdminScanner"));
const AdminSettings = lazy(() => import("./pages/Admin/AdminSettings"));
const AdminProfile = lazy(() => import("./pages/Admin/AdminProfile"));
const AdminActivities = lazy(() => import("./pages/Admin/AdminActivities"));
const AdminFinancials = lazy(() => import("./pages/Admin/AdminFinancials"));
const AdminUsers = lazy(() => import("./pages/Admin/AdminUsers"));

export default function App() {
  return (
    <Suspense fallback={<div role="status" style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#1b5f91", fontWeight: 800 }}>Cargando…</div>}>
      <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/registro" element={<RegistrationPage />} />
      <Route path="/legal" element={<LegalPage />} />
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/portal/login" element={<Navigate to="/admin/login" replace />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="profile" replace />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="participants" element={<PermissionRoute permission="REGISTRATIONS_READ"><AdminParticipants /></PermissionRoute>} />
        <Route path="participants/new" element={<PermissionRoute permission="REGISTRATIONS_WRITE"><AdminParticipantNew /></PermissionRoute>} />
        <Route path="sessions" element={<PermissionRoute permission="ATTENDANCE_MANAGE"><AdminSessions /></PermissionRoute>} />
        <Route path="scanner" element={<PermissionRoute permission="SCANNER_USE"><AdminScanner /></PermissionRoute>} />
        <Route path="workshops" element={<PermissionRoute permission="ACTIVITIES_MANAGE"><AdminActivities type="WORKSHOP" /></PermissionRoute>} />
        <Route path="visits" element={<PermissionRoute permission="ACTIVITIES_MANAGE"><AdminActivities type="VISIT" /></PermissionRoute>} />
        <Route path="financials" element={<PermissionRoute permission="FINANCIALS_VIEW"><AdminFinancials /></PermissionRoute>} />
        <Route path="settings" element={<PermissionRoute permission="SETTINGS_MANAGE"><AdminSettings /></PermissionRoute>} />
        <Route path="users" element={<PermissionRoute permission="USERS_MANAGE"><AdminUsers /></PermissionRoute>} />
        <Route path="badges" element={<Navigate to="../settings" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
