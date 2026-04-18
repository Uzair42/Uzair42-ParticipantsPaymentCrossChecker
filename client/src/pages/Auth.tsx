import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Loader2, ShieldCheck } from "lucide-react";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, navigate] = useLocation();

  const utils = trpc.useUtils();
  const loginMutation = trpc.auth.login.useMutation();
  const registerMutation = trpc.auth.register.useMutation();
  const googleLoginMutation = trpc.auth.googleLogin.useMutation();

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setIsLoading(true);
      await googleLoginMutation.mutateAsync({ token: credentialResponse.credential });
      await utils.auth.me.invalidate();
      const user = await utils.auth.me.fetch();
      toast.success("Successfully authenticated via Google!");
      if (user?.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (error: any) {
      toast.error(error.message || "Google login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        await loginMutation.mutateAsync({ email, password });
        toast.success("Successfully logged into Admin Portal!");
      } else {
        await registerMutation.mutateAsync({ name, email, password });
        toast.success("Successfully registered Admin credentials!");
      }
      await utils.auth.me.invalidate();
      const user = await utils.auth.me.fetch();
      if (user?.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (error: any) {
      toast.error(error.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-slate-100 to-slate-200 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 overflow-hidden">
        <CardHeader className="bg-slate-900 text-white pt-8 pb-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/20 rounded-full mx-auto mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">
            Administrator Portal
          </CardTitle>
          <CardDescription className="text-slate-400">
            CR / Admin access only
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 pb-8">
          <div className="grid gap-6">
            {/* Google Login */}
            <div className="flex flex-col gap-2 w-full items-center justify-center">
              <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ""}>
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => toast.error("Google Login Failed")}
                  useOneTap
                  theme="outline"
                  text="continue_with"
                />
              </GoogleOAuthProvider>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-400 font-medium">
                  Or use credentials
                </span>
              </div>
            </div>

            <form onSubmit={handleAdminEmailSubmit} className="grid gap-4">
              {!isLogin && (
                <div className="grid gap-2">
                  <Label htmlFor="name" className="text-slate-600">Full Name</Label>
                  <Input
                    id="name"
                    placeholder="Admin Name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={!isLogin}
                    disabled={isLoading}
                    className="bg-slate-50 focus-visible:ring-slate-400"
                  />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="email" className="text-slate-600">Administrator Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@murraycollege.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="bg-slate-50 focus-visible:ring-slate-400"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password" className="text-slate-600">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  minLength={6}
                  className="bg-slate-50 focus-visible:ring-slate-400"
                />
              </div>

              <Button type="submit" disabled={isLoading} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium shadow-md mt-2 h-11">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLogin ? "Sign In & Enter Dashboard" : "Register Credentials"}
              </Button>
            </form>

            <div className="text-center text-sm">
              {isLogin ? "Need to register? " : "Already have an account? "}
              <Button
                variant="link"
                className="p-0 h-auto font-semibold text-slate-900"
                onClick={() => setIsLogin(!isLogin)}
                disabled={isLoading}
              >
                {isLogin ? "Create Account" : "Sign In"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
