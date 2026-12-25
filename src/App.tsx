import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";
import { TopNav } from "@/components/TopNav";
import { useState } from "react";
import { SeasonalSnow } from "@/components/SeasonalSnow";
import { SiteFooter } from "@/components/SiteFooter";
import { SecurityTelemetry } from "@/components/SecurityTelemetry";
import CertificateGeneratorPage from './pages/admin/CertificateGeneratorPage';
import HomePage from "./pages/HomePage";
import AboutPage from "./pages/AboutPage";
import ResultsPage from "./pages/ResultsPage";
import ResultsSubmissionPage from "./pages/ResultsSubmissionPage";
import RegistrationPage from "./pages/RegistrationPage";
import RegisteredSchoolsPage from "./pages/RegisteredSchoolsPage";
import PaymentStatusPage from "./pages/PaymentStatusPage";
import ParticipationPage from "./pages/ParticipationPage";
import ParticipationConfirmationPage from "./pages/ParticipationConfirmationPage";
import ContactPage from "./pages/ContactPage";
import StorePage from "./pages/StorePage";
import AlmanacPage from "./pages/AlmanacPage";
import LegalPage from "./pages/LegalPage";
import AdminPaymentStatusPage from './pages/admin/PaymentStatusPage';
import StoreMaterialsPage from './pages/admin/StoreMaterialsPage';
import HallOfExcellenceManagementPage from './pages/admin/HallOfExcellenceManagementPage';
import ResultsManagementPage from './pages/admin/ResultsManagementPage';
import SchoolResultsManagementPage from './pages/admin/SchoolResultsManagementPage';
import ResultsSubmissionsPage from './pages/admin/ResultsSubmissionsPage';
import AdminToolsPage from './pages/admin/AdminToolsPage';
import SchoolManagementPage from './pages/admin/SchoolManagementPage';
import ExamSettingsPage from './pages/admin/ExamSettingsPage';
import AlmanacManagementPage from './pages/admin/AlmanacManagementPage';
import SecurityLogsPage from './pages/admin/SecurityLogsPage';
import SecurityOperationsPage from './pages/admin/SecurityOperationsPage';
import SecretariatManagementPage from './pages/admin/SecretariatManagementPage';
import AdminPage from "./pages/AdminPage";
import AuthPage from "./pages/AuthPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import NotFound from "./pages/NotFound";
import ResourceCentrePage from "./pages/ResourceCentrePage";
import NewsPage from "./pages/NewsPage";
import EventsPage from "./pages/EventsPage";
import HelpPage from "./pages/HelpPage";
import NewsManagementPage from "./pages/admin/NewsManagementPage";

const queryClient = new QueryClient();

const App = () => {
  const [snowEnabled, setSnowEnabled] = useState(true);
  const today = new Date();
  const christmasSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
          <div className="flex flex-col min-h-[100dvh] bg-background">
            <SecurityTelemetry />
            <TopNav christmasSeason={christmasSeason} snowEnabled={snowEnabled} onToggleSnow={() => setSnowEnabled(value => !value)} />
            <SeasonalSnow enabled={christmasSeason && snowEnabled} />
            <main className="flex flex-1 flex-col">
              <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/submit-results" element={<ResultsSubmissionPage />} />
              <Route path="/registration" element={<RegistrationPage />} />
              <Route path="/registered-schools" element={<RegisteredSchoolsPage />} />
              <Route path="/payment-status" element={<PaymentStatusPage />} />
              <Route path="/participation" element={<ParticipationConfirmationPage />} />
              <Route path="/participation-confirmation" element={<ParticipationConfirmationPage />} />
              <Route path="/participation-legacy" element={<ParticipationPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/store" element={<StorePage />} />
              <Route path="/almanac" element={<AlmanacPage />} />
              <Route path="/legal" element={<LegalPage />} />
              <Route path="/resources" element={<ResourceCentrePage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/admin/news" element={<NewsManagementPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/payments" element={<AdminPaymentStatusPage />} />
              <Route path="/admin/store" element={<StoreMaterialsPage />} />
              <Route path="/admin/hall-of-excellence" element={<HallOfExcellenceManagementPage />} />
              <Route path="/admin/results" element={<ResultsManagementPage />} />
              <Route path="/admin/school-results" element={<SchoolResultsManagementPage />} />
              <Route path="/admin/submissions" element={<ResultsSubmissionsPage />} />
              <Route path="/admin/tools" element={<AdminToolsPage />} />
              <Route path="/admin/schools" element={<SchoolManagementPage />} />
              <Route path="/admin/exam-settings" element={<ExamSettingsPage />} />
              <Route path="/admin/almanac" element={<AlmanacManagementPage />} />
              <Route path="/admin/security-logs" element={<SecurityLogsPage />} />
              <Route path="/admin/soc" element={<SecurityOperationsPage />} />
              <Route path="/admin/certificates" element={<CertificateGeneratorPage />} />
              <Route path="/admin/secretariat" element={<SecretariatManagementPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <div className="mt-auto">
              <SiteFooter />
            </div>
          </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
