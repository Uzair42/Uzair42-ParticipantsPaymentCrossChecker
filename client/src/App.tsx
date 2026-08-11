import type { ComponentType } from "react";
import { useEffect, useState, Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { getAdminSession } from "./lib/admin-session";

const Home = lazy(() => import("./pages/Home"));
const Register = lazy(() => import("./pages/Register"));
const ParticipantLogin = lazy(() => import("./pages/ParticipantLogin"));
const SubmitPayment = lazy(() => import("./pages/SubmitPayment"));
const ParticipantDashboard = lazy(() => import("./pages/ParticipantDashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const VerifyPass = lazy(() => import("./pages/VerifyPass"));
const SurveillancePanel = lazy(() => import("./pages/SurveillancePanel"));
const NotFound = lazy(() => import("./pages/NotFound"));

function AdminGate({ component: Component }: { component: ComponentType }) {
  const [, navigate] = useLocation();
  const [isAdmin, setIsAdmin] = useState(() => Boolean(getAdminSession()));

  useEffect(() => {
    const syncSession = () => setIsAdmin(Boolean(getAdminSession()));
    syncSession();
    window.addEventListener("storage", syncSession);
    window.addEventListener("focus", syncSession);

    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("focus", syncSession);
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      navigate("/llooggiinn", { replace: true });
    }
  }, [isAdmin, navigate]);

  if (!isAdmin) {
    return null;
  }

  return <Component />;
}

function AdminLoginGate() {
  const [, navigate] = useLocation();
  const [isAdmin, setIsAdmin] = useState(() => Boolean(getAdminSession()));

  useEffect(() => {
    const syncSession = () => setIsAdmin(Boolean(getAdminSession()));
    syncSession();
    window.addEventListener("storage", syncSession);
    window.addEventListener("focus", syncSession);

    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("focus", syncSession);
    };
  }, []);

  useEffect(() => {
    if (isAdmin) {
      navigate("/aaddmmiin", { replace: true });
    }
  }, [isAdmin, navigate]);

  if (isAdmin) {
    return null;
  }

  return <AdminLogin />;
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/register"} component={Register} />
      <Route path={"/participant-login"} component={ParticipantLogin} />
      <Route path={"/submit-payment"} component={SubmitPayment} />
      <Route path={"/dashboard"} component={ParticipantDashboard} />
      <Route path={"/verify-pass"} component={VerifyPass} />
      <Route path={"/llooggiinn"} component={AdminLoginGate} />
      <Route path={"/aaddmmiin"} component={() => <AdminGate component={AdminDashboard} />} />
      <Route path={"/ppaarrtl"} component={() => <AdminGate component={SurveillancePanel} />} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
      <div className="px-4 py-3 rounded-lg bg-slate-900/90 border border-slate-700 shadow-lg">Loading...</div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Suspense fallback={<LoadingScreen />}>
            <Router />
          </Suspense>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
