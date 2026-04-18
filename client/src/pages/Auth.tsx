import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";
import { useLocation } from "wouter";

export default function Auth() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-tr from-slate-100 to-slate-200 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 overflow-hidden">
        <CardHeader className="bg-slate-900 text-white pt-8 pb-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/20 rounded-full mx-auto mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Admin Access Removed</CardTitle>
          <CardDescription className="text-slate-400">
            The admin dashboard is now open directly without any authentication flow.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 pb-8 space-y-4">
          <p className="text-sm text-slate-600 text-center">
            Use the button below to go straight to payment management.
          </p>
          <Button
            onClick={() => navigate("/admin")}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium shadow-md h-11"
          >
            Open Admin Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
