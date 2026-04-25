import type { ComponentType } from "react";
import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Register from "./pages/Register";
import ParticipantLogin from "./pages/ParticipantLogin";
import SubmitPayment from "./pages/SubmitPayment";
import ParticipantDashboard from "./pages/ParticipantDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import VerifyPass from "./pages/VerifyPass";
import SurveillancePanel from "./pages/SurveillancePanel";
import { getAdminSession } from "./lib/admin-session";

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

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
