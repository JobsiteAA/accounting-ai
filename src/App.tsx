import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/pages/LoginPage";
import { Dashboard } from "@/features/dashboard/Dashboard";
import { JobsPage } from "@/features/jobs/JobsPage";
import { ContractorsPage } from "@/features/contractors/ContractorsPage";
import { InvoicingPage } from "@/features/invoicing/InvoicingPage";
import { PayrollPage } from "@/features/payroll/PayrollPage";
import { ReportsPage } from "@/features/reports/ReportsPage";
import { AIAssistantPage } from "@/features/ai-assistant/AIAssistantPage";
import { WaiversPage } from "@/features/waivers/WaiversPage";
import { AccountsPayablePage } from "@/features/accounts-payable/AccountsPayablePage";
import { useAuthStore } from "@/store/authStore";
import { supabase, USE_MOCK } from "@/lib/supabase";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { _setFromSession } = useAuthStore();

  // Wire up Supabase auth state listener (no-op in mock mode)
  useEffect(() => {
    if (USE_MOCK) return;

    // Check existing session on mount
    supabase.auth.getSession().then(({ data }) => {
      _setFromSession(data.session);
    });

    // Listen for sign-in / sign-out events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      _setFromSession(session);
    });

    return () => subscription.unsubscribe();
  }, [_setFromSession]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="contractors" element={<ContractorsPage />} />
        <Route path="invoicing" element={<InvoicingPage />} />
        <Route path="ap" element={<AccountsPayablePage />} />
        <Route path="waivers" element={<WaiversPage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="ai" element={<AIAssistantPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
