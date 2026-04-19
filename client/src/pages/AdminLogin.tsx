import { FormEvent, useState } from "react";
import { useLocation } from "wouter";
import { Mail, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isValidAdminCredentials, saveAdminSession } from "@/lib/admin-session";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const [loginForm, setLoginForm] = useState({
    email: "it.murray.college@gmail.com",
    password: "",
  });

  async function handleAdminLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      if (!isValidAdminCredentials(loginForm.email, loginForm.password)) {
        throw new Error("Invalid admin email or password.");
      }

      setLoginForm((prev) => ({ ...prev, password: "" }));
      saveAdminSession();
      toast.success("Admin access granted.");
      navigate("/aaddmmiin", { replace: true });
    } catch (error: any) {
      toast.error(error?.message || "Admin login failed");
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fef3c7_0%,transparent_28%),linear-gradient(180deg,#0f172a_0%,#173f31_42%,#f4f1e8_100%)] px-4 py-12">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-0 bg-white/10 text-white shadow-[0_24px_80px_rgba(15,23,42,0.45)] backdrop-blur-xl">
          <CardContent className="p-8 sm:p-10">
            <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-amber-100">
              Admin authentication enabled
            </div>
            <h1 className="mt-6 max-w-2xl text-4xl font-black uppercase tracking-[0.08em] sm:text-5xl">
              Murray College control room
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-emerald-50/90">
              Sign in first at <span className="font-mono text-amber-100">/login</span>. The admin dashboard at <span className="font-mono text-amber-100">/admin</span> now requires an active admin session.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100">Login Route</p>
                <p className="mt-2 break-all text-sm font-bold text-white">/login</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100">Dashboard</p>
                <p className="mt-2 break-all text-sm font-bold text-white">/admin</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100">Access</p>
                <p className="mt-2 break-all text-sm font-bold text-white">Cookie-protected</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 bg-white/95 shadow-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <LockKeyhole className="h-5 w-5 text-emerald-700" />
              Admin login
            </CardTitle>
            <CardDescription>
              Sign in with the configured admin email and password to review participants.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdminLogin} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Admin email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                    className="pl-9"
                    placeholder="Enter admin password"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-[#173f31] text-white hover:bg-[#0f2b21]"
              >
                <ShieldCheck className="mr-2 h-4 w-4" />
                Unlock admin dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
