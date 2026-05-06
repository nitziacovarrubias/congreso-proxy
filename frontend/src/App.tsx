import { Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import LoginPage from "./pages/LoginPage/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";

import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import AdminParticipants from "./pages/Admin/AdminParticipants";
import AdminParticipantNew from "./pages/Admin/AdminParticipantNew";
import AdminSessions from "./pages/Admin/AdminSessions";
import AdminAccess from "./pages/Admin/AdminAccess";

import StaffHome from "./pages/StaffHome/StaffHome";

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/portal/login" element={<LoginPage />} />

      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allow={["ADMIN"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="participants" element={<AdminParticipants />} />
        <Route path="participants/new" element={<AdminParticipantNew />} />
        <Route path="sessions" element={<AdminSessions />} />
        <Route path="access" element={<AdminAccess />} />
      </Route>

      <Route
        path="/staff"
        element={
          <ProtectedRoute allow={["ADMIN", "STAFF"]}>
            <StaffHome />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default App;
