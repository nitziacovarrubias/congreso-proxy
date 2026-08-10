import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Landing from "./pages/Landing";
import ProtectedRoute from "./components/ProtectedRoute";

const RegistrationPage = lazy(() => import("./pages/Registration/RegistrationPage"));
const LegalPage = lazy(() => import("./pages/LegalPage"));
const LoginPage = lazy(() => import("./pages/LoginPage/LoginPage"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/Admin/AdminDashboard"));
const AdminParticipants = lazy(() => import("./pages/Admin/AdminParticipants"));
const AdminParticipantNew = lazy(() => import("./pages/Admin/AdminParticipantNew"));
const AdminSessions = lazy(() => import("./pages/Admin/AdminSessions"));
const AdminScanner = lazy(() => import("./pages/Admin/AdminScanner"));
const AdminBadges = lazy(() => import("./pages/Admin/AdminBadges"));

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
        <Route index element={<AdminDashboard />} />
        <Route path="participants" element={<AdminParticipants />} />
        <Route path="participants/new" element={<AdminParticipantNew />} />
        <Route path="sessions" element={<AdminSessions />} />
        <Route path="scanner" element={<AdminScanner />} />
        <Route path="badges" element={<AdminBadges />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}