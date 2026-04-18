import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { CheckCircle2, Users, Building, ShieldCheck, ArrowRight } from "lucide-react";

import { useEffect } from "react";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    }
  }, [isAuthenticated, user, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center">
              <Building className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-800">Murray College Management</span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                <span className="text-sm font-medium text-slate-600 mr-4">User: {user.name}</span>
                {user.role === "admin" ? (
                  <Button onClick={() => navigate("/admin")} className="bg-slate-800 text-white hover:bg-slate-700">
                    Administration Panel
                  </Button>
                ) : (
                  <Button onClick={() => navigate("/dashboard")} className="bg-slate-800 text-white hover:bg-slate-700">
                    Participant Portal
                  </Button>
                )}
              </>
            ) : (
              <Button onClick={() => navigate(getLoginUrl())} className="bg-slate-800 text-white hover:bg-slate-700">
                System Login
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight">
              Event & Registration Management System
            </h1>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed max-w-lg">
              Official internal helper tool for Murray College Sialkot. Streamline participant registrations, verify fee submissions securely, and issue official event passes.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              {!isAuthenticated ? (
                <>
                  <Button
                    onClick={() => navigate(getLoginUrl())}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg rounded-lg"
                  >
                    Start Registration (Sign In)
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                  <Button
                    onClick={() => navigate(getLoginUrl())}
                    variant="outline"
                    className="px-8 py-6 text-lg rounded-lg border-2 border-slate-300 bg-white"
                  >
                    Staff / Admin Login
                  </Button>
                </>
              ) : user?.role === "admin" ? (
                <Button
                  onClick={() => navigate("/admin")}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-6 text-lg rounded-lg"
                >
                  Enter Administration Panel
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              ) : (
                <Button
                  onClick={() => navigate("/dashboard")}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-6 text-lg rounded-lg"
                >
                  Enter Participant Portal
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <Users className="w-8 h-8 text-blue-600 mb-2" />
                <CardTitle className="text-lg">Registration Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">Collect and organize student data securely for upcoming academic events.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CheckCircle2 className="w-8 h-8 text-green-600 mb-2" />
                <CardTitle className="text-lg">Students & CR Helper</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">Easily verify your event payments whether they were submitted offline via cash to CRs or online.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <ShieldCheck className="w-8 h-8 text-slate-800 mb-2" />
                <CardTitle className="text-lg">Secure Passes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">Generate unique QR passes upon successful verification.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-slate-500" />
            <span className="font-semibold text-slate-300">Murray College Sialkot</span>
          </div>
          <p className="text-sm">Developed by <strong>mu42</strong></p>
        </div>
      </footer>
    </div>
  );
}
