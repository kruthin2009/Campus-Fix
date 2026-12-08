import { Route, BrowserRouter, Routes } from "react-router-dom";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute } from "./routes/ProtectedRoute";

import { LoginPage } from "./pages/auth/LoginPage";
import { SignUpPage } from "./pages/auth/SignUpPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { ProfileMissingPage } from "./pages/auth/ProfileMissingPage";
import { StudentOnboardingPage } from "./pages/auth/StudentOnboardingPage";

import { AdminPortalLayout } from "./pages/admin/AdminPortalLayout";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminTowersPage } from "./pages/admin/AdminTowersPage";
import { AdminDepartmentsPage } from "./pages/admin/AdminDepartmentsPage";
import { AdminWorkersPage } from "./pages/admin/AdminWorkersPage";
import { AdminTeamsPage } from "./pages/admin/AdminTeamsPage";
import { AdminComplaintsPage } from "./pages/admin/AdminComplaintsPage";
import { AdminReopenRequestsPage } from "./pages/admin/AdminReopenRequestsPage";
import { AdminComplaintDetailPage } from "./pages/admin/AdminComplaintDetailPage";
import { AdminNotificationsPage } from "./pages/admin/AdminNotificationsPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminSettingsPage } from "./pages/admin/AdminSettingsPage";

import { StudentPortalLayout } from "./pages/student/StudentPortalLayout";
import { TowerSelectPage } from "./pages/student/TowerSelectPage";
import { RaiseComplaintPage } from "./pages/student/RaiseComplaintPage";
import { ComplaintConfirmationPage } from "./pages/student/ComplaintConfirmationPage";
import { MyComplaintsPage } from "./pages/student/MyComplaintsPage";
import { StudentComplaintDetailPage } from "./pages/student/StudentComplaintDetailPage";
import { AnnouncementsPage } from "./pages/student/AnnouncementsPage";

import { WorkerPortalLayout } from "./pages/worker/WorkerPortalLayout";
import { WorkerDashboardPage } from "./pages/worker/WorkerDashboardPage";
import { WorkerComplaintDetailPage } from "./pages/worker/WorkerComplaintDetailPage";
import { WorkerAnnouncementsPage } from "./pages/worker/WorkerAnnouncementsPage";
import { PublicHomePage } from "./pages/PublicHomePage";
import { GovernancePage, PolicyPage, PoliciesIndexPage } from "./pages/legal/PolicyPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { CookieBanner } from "./components/common/CookieBanner";
import { AnalyticsLoader } from "./components/common/AnalyticsLoader";
import { AdminOperationsPage } from "./pages/admin/AdminOperationsPage";
import { AdminAnnouncementsPage } from "./pages/admin/AdminAnnouncementsPage";
import { AdminCampusIntelligencePage } from "./pages/admin/AdminCampusIntelligencePage";


class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : "Unexpected application error.",
    };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.error("CampusFix runtime error:", error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="full-screen-center" style={{ padding: "2rem", textAlign: "center" }}>
        <h2>CampusFix encountered an error</h2>
        <p style={{ maxWidth: 640, margin: "0 auto 1rem" }}>{this.state.message}</p>
        <button className="btn btn--primary" onClick={() => window.location.reload()}>
          Reload CampusFix
        </button>
      </div>
    );
  }
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<PublicHomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/profile-missing" element={<ProfileMissingPage />} />
      <Route path="/complete-profile" element={<StudentOnboardingPage />} />
      <Route path="/policies" element={<PoliciesIndexPage />} />
      <Route path="/policies/governance" element={<GovernancePage />} />
      <Route path="/privacy" element={<PolicyPage type="privacy" />} />
      <Route path="/policies/privacy" element={<PolicyPage type="privacy" />} />
      <Route path="/terms" element={<PolicyPage type="terms" />} />
      <Route path="/policies/terms" element={<PolicyPage type="terms" />} />
      <Route path="/acceptable-use" element={<PolicyPage type="acceptable" />} />
      <Route path="/policies/acceptable-use" element={<PolicyPage type="acceptable" />} />
      <Route path="/policies/rules" element={<PolicyPage type="rules" />} />
      <Route path="/security" element={<PolicyPage type="security" />} />
      <Route path="/policies/security" element={<PolicyPage type="security" />} />
      <Route path="/cookies" element={<PolicyPage type="cookies" />} />
      <Route path="/policies/cookies" element={<PolicyPage type="cookies" />} />
      <Route path="/data-retention" element={<PolicyPage type="retention" />} />
      <Route path="/policies/data-retention" element={<PolicyPage type="retention" />} />
      <Route path="/accessibility" element={<PolicyPage type="accessibility" />} />
      <Route path="/policies/accessibility" element={<PolicyPage type="accessibility" />} />
      <Route path="/privacy-requests" element={<PolicyPage type="requests" />} />
      <Route path="/policies/privacy-requests" element={<PolicyPage type="requests" />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin", "administrative", "administrator"]}>
            <AdminPortalLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="towers" element={<AdminTowersPage />} />
        <Route path="departments" element={<AdminDepartmentsPage />} />
        <Route path="workers" element={<AdminWorkersPage />} />
        <Route path="teams" element={<AdminTeamsPage />} />
        <Route path="complaints" element={<AdminComplaintsPage />} />
        <Route path="reopen-requests" element={<AdminReopenRequestsPage />} />
        <Route path="complaints/:reportId" element={<AdminComplaintDetailPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="campus-intelligence" element={<AdminCampusIntelligencePage />} />
        <Route path="operations" element={<AdminOperationsPage />} />
        <Route path="announcements" element={<AdminAnnouncementsPage />} />
      </Route>

      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentPortalLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TowerSelectPage />} />
        <Route path="raise/:towerId" element={<RaiseComplaintPage />} />
        <Route path="confirmation/:reportId" element={<ComplaintConfirmationPage />} />
        <Route path="complaints" element={<MyComplaintsPage />} />
        <Route path="complaints/:reportId" element={<StudentComplaintDetailPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
      </Route>

      <Route
        path="/worker"
        element={
          <ProtectedRoute allowedRoles={["operations"]}>
            <WorkerPortalLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<WorkerDashboardPage />} />
        <Route path="announcements" element={<WorkerAnnouncementsPage />} />
        <Route path="complaints/:reportId" element={<WorkerComplaintDetailPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              <AppRoutes />
              <AnalyticsLoader />
              <CookieBanner />
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
