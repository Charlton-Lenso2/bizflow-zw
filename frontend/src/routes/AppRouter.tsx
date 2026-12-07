import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LandingPage } from "../features/landing/pages/LandingPage";
import { LegalPage } from "../features/legal/pages/LegalPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { SignupPage } from "../features/auth/pages/SignupPage";
import { BusinessOnboardingPage } from "../features/business/pages/BusinessOnboardingPage";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { CalculatorPage } from "../features/calculator/pages/CalculatorPage";
import { CataloguePage } from "../features/catalogue/pages/CataloguePage";
import { InventoryPage } from "../features/inventory/pages/InventoryPage";
import { CustomerDirectoryPage } from "../features/customers/pages/CustomerDirectoryPage";
import { CustomerDetailPage } from "../features/customers/pages/CustomerDetailPage";
import { POSPage } from "../features/sales/pages/POSPage";
import { SalesPage } from "../features/sales/pages/SalesPage";
import { SaleDetailPage } from "../features/sales/pages/SaleDetailPage";
import { AiAssistantPage } from "../features/ai/pages/AiAssistantPage";
import { PackagingPage } from "../features/packaging/pages/PackagingPage";
import { CreditPage } from "../features/credit/pages/CreditPage";
import { ReportsPage } from "../features/reports/pages/ReportsPage";
import { SettingsPage } from "../features/settings/pages/SettingsPage";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../features/auth/hooks/useAuth";
import { SplashScreen } from "../components/ui/SplashScreen";
import { ProtectedRoute } from "./ProtectedRoute";

function PublicRoute({ children }: { children: ReactNode }) {
  const { session, isLoading } = useAuth();

  if (isLoading) {
    return <SplashScreen message="Preparing your workspace..." />;
  }

  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/privacy" element={<LegalPage />} />
      <Route path="/terms" element={<LegalPage />} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      <Route
        path="/signup"
        element={
          <PublicRoute>
            <SignupPage />
          </PublicRoute>
        }
      />

      <Route element={<ProtectedRoute />}>
        <Route
          path="/dashboard"
          element={
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          }
        />

        <Route
          path="/catalogue"
          element={
            <AppLayout>
              <CataloguePage />
            </AppLayout>
          }
        />

        <Route
          path="/inventory"
          element={
            <AppLayout>
              <InventoryPage />
            </AppLayout>
          }
        />

        <Route
          path="/pos"
          element={
            <AppLayout>
              <POSPage />
            </AppLayout>
          }
        />

        <Route
          path="/calculator"
          element={
            <AppLayout>
              <CalculatorPage />
            </AppLayout>
          }
        />

        <Route
          path="/customers"
          element={
            <AppLayout>
              <CustomerDirectoryPage />
            </AppLayout>
          }
        />

        <Route
          path="/customers/:customerId"
          element={
            <AppLayout>
              <CustomerDetailPage />
            </AppLayout>
          }
        />

        <Route
          path="/sales"
          element={
            <AppLayout>
              <SalesPage />
            </AppLayout>
          }
        />

        <Route
          path="/sales/:saleId"
          element={
            <AppLayout>
              <SaleDetailPage />
            </AppLayout>
          }
        />

        <Route path="/onboarding" element={<BusinessOnboardingPage />} />

        <Route
          path="/ai"
          element={
            <AppLayout>
              <AiAssistantPage />
            </AppLayout>
          }
        />

        <Route
          path="/packaging"
          element={
            <AppLayout>
              <PackagingPage />
            </AppLayout>
          }
        />

        <Route
          path="/credit"
          element={
            <AppLayout>
              <CreditPage />
            </AppLayout>
          }
        />

        <Route
          path="/reports"
          element={
            <AppLayout>
              <ReportsPage />
            </AppLayout>
          }
        />

        <Route
          path="/settings"
          element={
            <AppLayout>
              <SettingsPage />
            </AppLayout>
          }
        />

        </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
