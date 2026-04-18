import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

export default function Auth() {
  return (
    <div className="min-h-screen bg-gradient-to-tr from-slate-100 to-slate-200 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 overflow-hidden">
        <CardHeader className="bg-slate-900 text-white pt-8 pb-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/20 rounded-full mx-auto mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Route Unlisted</CardTitle>
          <CardDescription className="text-slate-400">
            This project no longer exposes an admin entry point from public pages.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 pb-8">
          <p className="text-sm text-slate-600 text-center">
            Use the internal route directly if you already know it.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
