import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import PortfolioPage from "@/pages/PortfolioPage";
import AdminLogin from "@/pages/AdminLogin";
import AdminLayout from "@/pages/admin/AdminLayout";
import AdminProjects from "@/pages/admin/AdminProjects";
import AdminWork from "@/pages/admin/AdminWork";
import AdminSkills from "@/pages/admin/AdminSkills";
import AdminProfile from "@/pages/admin/AdminProfile";

export default function App() {
  return (
    <BrowserRouter>
      <TooltipProvider>
        <Routes>
          <Route path="/" element={<PortfolioPage />} />
          {/* Hidden admin area — not linked from any navbar or footer. */}
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/projects" replace />} />
            <Route path="projects" element={<AdminProjects />} />
            <Route path="work" element={<AdminWork />} />
            <Route path="skills" element={<AdminSkills />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="*" element={<Navigate to="/admin/projects" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="bottom-right" richColors />
      </TooltipProvider>
    </BrowserRouter>
  );
}
