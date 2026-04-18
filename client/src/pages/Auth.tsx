import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Loader2, ShieldCheck, UserCircle } from "lucide-react";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
        toast.success("Successfully registered Master credentials!");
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
        <div className="bg-slate-900 h-2 w-full absolute top-0 left-0" />
        <CardHeader className="space-y-1 pb-4 pt-8 text-center">
          <CardTitle className="text-3xl font-bold tracking-tight text-slate-800">
            System Identity
          </CardTitle>
          <CardDescription className="text-slate-500">
            Select your portal to authenticate your session
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="participant" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 h-12 bg-slate-100">
              <TabsTrigger value="participant" className="font-semibold text-sm h-full data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <UserCircle className="w-4 h-4 mr-2" />
                Participant
              </TabsTrigger>
              <TabsTrigger value="admin" className="font-semibold text-sm h-full data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <ShieldCheck className="w-4 h-4 mr-2" />
                Administrator
              </TabsTrigger>
            </TabsList>

            {/* PARTICIPANT TAB */}
            <TabsContent value="participant" className="animate-in fade-in-50 zoom-in-95 duration-200 focus-visible:outline-none focus-visible:ring-0">
              <div className="flex flex-col items-center justify-center py-8 space-y-6">
                <div className="text-center space-y-2">
                  <h3 className="font-bold text-lg text-slate-700">Quick Registration & Sign In</h3>
                  <p className="text-sm text-slate-500 max-w-xs mx-auto">
                    Murray College Sialkot participants only need their Google account to instantly link into the workspace.
                  </p>
                </div>
                
                <script src="https://accounts.google.com/gsi/client" async defer></script>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 w-full flex justify-center hover:shadow-md transition-shadow">
                  <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ""}>
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => toast.error("Google Login Failed")}
                      useOneTap
                      theme="filled_blue"
                      shape="pill"
                    />
                  </GoogleOAuthProvider>
                </div>
              </div>
            </TabsContent>

            {/* ADMIN TAB */}
            <TabsContent value="admin" className="animate-in fade-in-50 zoom-in-95 duration-200 focus-visible:outline-none focus-visible:ring-0">
              <div className="grid gap-6">
                
                <div className="flex flex-col gap-2 relative z-10 w-full items-center justify-center pt-2">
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
                      Or continue securely
                    </span>
                  </div>
                </div>

                <form onSubmit={handleAdminEmailSubmit} className="grid gap-4 mt-2">
                  {!isLogin && (
                    <div className="grid gap-2">
                      <Label htmlFor="name" className="text-slate-600">Full Name</Label>
                      <Input
                        id="name"
                        placeholder="System Admin"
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
                    <Label htmlFor="password" className="text-slate-600">Security Phrase</Label>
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
                  {isLogin ? "Require initial setup? " : "Already established? "}
                  <Button
                    variant="link"
                    className="p-0 h-auto font-semibold text-slate-900"
                    onClick={() => setIsLogin(!isLogin)}
                    disabled={isLoading}
                  >
                    {isLogin ? "Initialize Account" : "Access Console"}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
