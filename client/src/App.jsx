import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, PortalRoute, ProtectedRoute } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { TimerProvider } from './context/TimerContext';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import PortalLayout from './layouts/PortalLayout';
import PageFallback from './components/PageFallback';
import { EASE } from './utils/motion';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const VerifyResetOtpPage = lazy(() => import('./pages/VerifyResetOtpPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CasesPage = lazy(() => import('./pages/CasesPage'));
const ClientsPage = lazy(() => import('./pages/ClientsPage'));
const DraftsPage = lazy(() => import('./pages/DraftsPage'));
const RegistryPage = lazy(() => import('./pages/RegistryPage'));
const ITRPage = lazy(() => import('./pages/ITRPage'));
const GSTPage = lazy(() => import('./pages/GSTPage'));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const DelegationsPage = lazy(() => import('./pages/DelegationsPage'));
const AccountSettingsPage = lazy(() => import('./pages/AccountSettingsPage'));
const CauseListPage = lazy(() => import('./pages/CauseListPage'));
const LimitationsPage = lazy(() => import('./pages/LimitationsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const EsignPage = lazy(() => import('./pages/EsignPage'));
const ResearchPage = lazy(() => import('./pages/ResearchPage'));
const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage'));
const SavedResearchPage = lazy(() => import('./pages/SavedResearchPage'));
const StatuteBrowserPage = lazy(() => import('./pages/StatuteBrowserPage'));
const JudgmentSearchPage = lazy(() => import('./pages/JudgmentSearchPage'));
const RateTablesPage = lazy(() => import('./pages/RateTablesPage'));
const PortalHomePage = lazy(() => import('./pages/portal/PortalHomePage'));
const PortalCasePage = lazy(() => import('./pages/portal/PortalCasePage'));

export default function App() {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: EASE, duration: 0.3 }}>
      <AuthProvider>
        <AppProvider>
          <TimerProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route element={<AuthLayout />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/verify-reset-otp" element={<VerifyResetOtpPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                  </Route>
                  <Route path="/sign/:token" element={<EsignPage />} />
                  <Route
                    element={
                      <PortalRoute>
                        <PortalLayout />
                      </PortalRoute>
                    }
                  >
                    <Route path="/portal" element={<PortalHomePage />} />
                    <Route path="/portal/cases/:id" element={<PortalCasePage />} />
                  </Route>
                  <Route
                    element={
                      <ProtectedRoute>
                        <AppLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/cases" element={<CasesPage />} />
                    <Route path="/clients" element={<ClientsPage />} />
                    <Route path="/drafts" element={<DraftsPage />} />
                    <Route path="/ai" element={<AIAssistantPage />} />
                    <Route path="/research" element={<ResearchPage />} />
                    <Route path="/research/saved" element={<SavedResearchPage />} />
                    <Route path="/research/statutes" element={<StatuteBrowserPage />} />
                    <Route path="/judgments" element={<JudgmentSearchPage />} />
                    <Route path="/registry" element={<RegistryPage />} />
                    <Route path="/rate-tables" element={<RateTablesPage />} />
                    <Route path="/itr" element={<ITRPage />} />
                    <Route path="/gst" element={<GSTPage />} />
                    <Route path="/documents" element={<DocumentsPage />} />
                    <Route path="/calendar" element={<CalendarPage />} />
                    <Route path="/cause-list" element={<CauseListPage />} />
                    <Route path="/limitations" element={<LimitationsPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route path="/delegations" element={<DelegationsPage />} />
                    <Route path="/account" element={<AccountSettingsPage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </TimerProvider>
        </AppProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
