import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/auth";
import { StoreDraftProvider } from "@/context/store-draft";
import Landing from "@/pages/Landing";
import { LoginPage, RegisterPage } from "@/pages/Auth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Overview from "@/pages/dashboard/Overview";
import Wizard from "@/pages/dashboard/Wizard";
import ShopifyPage from "@/pages/dashboard/Shopify";
import AdminPage from "@/pages/dashboard/Admin";

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-label="Loading" />
      </div>
    );
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
}

// HashRouter keeps deep links working on any static host (and in previews) with no server rewrites.
export default function App() {
  return (
    <AuthProvider>
      <StoreDraftProvider>
        <HashRouter>
          <ScrollManager />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/app"
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<Overview />} />
              <Route path="wizard" element={<Wizard />} />
              <Route path="shopify" element={<ShopifyPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </StoreDraftProvider>
    </AuthProvider>
  );
}
