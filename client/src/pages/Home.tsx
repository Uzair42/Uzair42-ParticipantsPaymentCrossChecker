import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getParticipantSession } from "@/lib/participant-session";
import { useLocation } from "wouter";
import { ArrowRight, Building, CheckCircle2, ShieldCheck, Users } from "lucide-react";

export default function Home() {
  const [, navigate] = useLocation();
  const participantSession = getParticipantSession();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center">
              <Building className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-800">Murray College Management</span>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={() => navigate("/admin")} variant="outline" className="border-slate-300">
              Open Admin Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight">
              Event & Registration Management System
            </h1>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed max-w-lg">
              Register participants, submit fee proofs, and manage event passes without any login flow.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={() => navigate("/register")}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg rounded-lg"
              >
                Register Now
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button
                onClick={() => navigate(participantSession ? "/dashboard" : "/participant-login")}
                variant="outline"
                className="px-8 py-6 text-lg rounded-lg border-2 border-slate-300 bg-white"
              >
                {participantSession ? "Continue Dashboard" : "Open Existing Dashboard"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <Users className="w-8 h-8 text-blue-600 mb-2" />
                <CardTitle className="text-lg">Registration Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">Collect and organize student data for upcoming academic events.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CheckCircle2 className="w-8 h-8 text-green-600 mb-2" />
                <CardTitle className="text-lg">Students & CR Helper</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">Verify event payments whether they were submitted offline or online.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <ShieldCheck className="w-8 h-8 text-slate-800 mb-2" />
                <CardTitle className="text-lg">Open Access Flow</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">Participants reopen their dashboard with email and roll number, no authentication required.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-slate-500" />
            <span className="font-semibold text-slate-300">Murray College Sialkot</span>
          </div>
          <p className="text-sm">Developed by <strong>MU42</strong></p>
        </div>
      </footer>
    </div>
  );
}
