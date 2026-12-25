import React, { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import type { MeResponse, Role } from "portal-shared";
import { api } from "./api";
import AttendancePage from "./pages/AttendancePage";
import ExamPage from "./pages/ExamPage";
import LoginPage from "./pages/LoginPage";
import OnboardingPage from "./pages/OnboardingPage";
import MyAttendancePage from "./pages/MyAttendancePage";
import DashboardPage from "./pages/DashboardPage";
import SessionsPage from "./pages/SessionsPage";
import StudentsPage from "./pages/StudentsPage";
import SemestersPage from "./pages/SemestersPage";
import ExamsPage from "./pages/ExamsPage";
import ExamSubmissionsPage from "./pages/ExamSubmissionsPage";
import AssignmentsPage from "./pages/AssignmentsPage";
import CourseContentPage from "./pages/CourseContentPage";
import ExamAnalysisPage from "./pages/ExamAnalysisPage";
import Nav from "./components/Nav";
import PageTitle from "./components/PageTitle";
import ErrorBoundary from "./components/ErrorBoundary";
import StudentAssignmentsPage from "./pages/StudentAssignmentsPage";
import StudentAssignmentDetailPage from "./pages/StudentAssignmentDetailPage";
import CheckpointsPage from "./pages/CheckpointsPage";
function NavLayout({ student, children }: { student?: boolean; children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Nav student={student} />
      <main id="main-content" tabIndex={-1}>{children}</main>
    </>
  );
}

function ProtectedRoute({
  role,
  children,
}: {
  role: Role | null | undefined;
  children: ReactNode;
}) {
  if (role === undefined) return <p>Loading...</p>;
  if (role !== "admin") return <Navigate to="/login" replace />;
  return <NavLayout>{children}</NavLayout>;
}

function StudentRoute({
  me,
  children,
}: {
  me: MeResponse | null | undefined;
  children: ReactNode;
}) {
  if (me === undefined) return <p>Loading...</p>;
  if (me?.role !== "student") return <Navigate to="/login" replace />;
  if (!me.student) return <Navigate to="/onboarding" replace />;
  return <NavLayout student>{children}</NavLayout>;
}

export default function App() {
  const [me, setMe] = useState<MeResponse | null>();

  useEffect(() => {
    api
      .me()
      .then(setMe)
      .catch(() => setMe(null));
  }, []);

  const role = me?.role;

  return (
    <BrowserRouter>
      <PageTitle />
      <ErrorBoundary>
        <Routes>
          <Route
            path="/attendance"
            element={
              <StudentRoute me={me}>
                <AttendancePage />
              </StudentRoute>
            }
          />
          <Route
            path="/my-attendance"
            element={
              <StudentRoute me={me}>
                <MyAttendancePage />
              </StudentRoute>
            }
          />
          <Route
            path="/onboarding"
            element={
              me === undefined ? (
                <p>Loading...</p>
              ) : me?.role === "student" && !me.student ? (
                <NavLayout student><OnboardingPage /></NavLayout>
              ) : (
                <Navigate
                  to={me?.role === "admin" ? "/dashboard" : "/login"}
                  replace
                />
              )
            }
          />
          <Route
            path="/me/assignments"
            element={
              <NavLayout><StudentAssignmentsPage /></NavLayout>
            }
          />
          <Route
            path="/me/assignments/:id"
            element={
              <NavLayout><StudentAssignmentDetailPage /></NavLayout>
            }
          />
          <Route path="/exam/:token" element={<main><ExamPage /></main>} />

          <Route
            path="/login"
            element={
              <main><LoginPage
                onLogin={async () => {
                  const currentUser = await api.me();
                  setMe(currentUser);
                }}
              /></main>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute role={role}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sessions"
            element={
              <ProtectedRoute role={role}>
                <SessionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students"
            element={
              <ProtectedRoute role={role}>
                <StudentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/semesters"
            element={
              <ProtectedRoute role={role}>
                <SemestersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/exams"
            element={
              <ProtectedRoute role={role}>
                <ExamsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/exams/:id/submissions"
            element={
              <ProtectedRoute role={role}>
                <ExamSubmissionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/assignments"
            element={
              <ProtectedRoute role={role}>
                <AssignmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/content"
            element={
              <ProtectedRoute role={role}>
                <CourseContentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/exams/:id/analysis"
            element={
              <ProtectedRoute role={role}>
                <ExamAnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkpoints"
            element={
              <ProtectedRoute role={role}>
                <CheckpointsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
