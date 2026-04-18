import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Register from "./pages/Register";
import ParticipantLogin from "./pages/ParticipantLogin";
import SubmitPayment from "./pages/SubmitPayment";
import ParticipantDashboard from "./pages/ParticipantDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Auth from "./pages/Auth";
import { useAuth } from "./_core/hooks/useAuth";
import { Loader2 } from "lucide-react";

function ProtectedRoute({ component: Component, requiredRole }: { component: React.ComponentType; requiredRole?: string }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Redirect participants to participant-login, admins to /auth
    if (requiredRole === "admin") {
      window.location.href = "/auth";
    } else {
      window.location.href = "/participant-login";
    }
    return null;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <NotFound />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      {/* Public routes — no auth needed */}
      <Route path={"/register"} component={Register} />
      <Route path={"/participant-login"} component={ParticipantLogin} />
      <Route path={"/auth"} component={Auth} />
      {/* Participant routes — need session (auto-set after registration) */}
      <Route path={"/submit-payment"}>
        {() => <ProtectedRoute component={SubmitPayment} />}
      </Route>
      <Route path={"/dashboard"}>
        {() => <ProtectedRoute component={ParticipantDashboard} />}
      </Route>
      {/* Admin routes */}
      <Route path={"/admin"}>
        {() => <ProtectedRoute component={AdminDashboard} requiredRole="admin" />}
      </Route>
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
