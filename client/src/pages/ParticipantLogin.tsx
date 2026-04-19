import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { saveParticipantSession } from "@/lib/participant-session";
import { ArrowRight, Loader2, UserCircle } from "lucide-react";

export default function ParticipantLogin() {
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, navigate] = useLocation();
  const loginMutation = trpc.auth.participantLogin.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await loginMutation.mutateAsync({ email, rollNumber });
      const participant = result.participant;

      if (!participant?._id) {
        throw new Error("Participant record was not returned");
      }

      saveParticipantSession({
        participantId: participant._id.toString(),
        name: participant.name,
        email: participant.email,
        phone: participant.phone,
        rollNumber: participant.rollNumber,
        semester: participant.semester,
        shift: participant.shift,
      });

      toast.success("Welcome back!");
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      toast.error(error.message || "Sign in failed. Check your email and roll number.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <Card className="py-0 w-full max-w-md shadow-2xl border-0 overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-[#492828] to-[#656D3F] text-white pt-8 pb-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/20 rounded-full mx-auto mb-4">
            <UserCircle className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Open Participant Access</CardTitle>
          <CardDescription className="text-purple-200">
            Enter your registered email and roll number to reopen your dashboard
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 pb-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-700 font-semibold">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="e.g., haider@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rollNumber" className="text-gray-700 font-semibold">Roll Number</Label>
              <Input
                id="rollNumber"
                type="text"
                placeholder="e.g., 22024156-037"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                required
                disabled={isLoading}
                className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-[#656D3F] to-[#792828] hover:from-[#966D3F] hover:to-[#392828] text-white font-semibold h-11 mt-2"
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
              {isLoading ? "Opening..." : "Open Dashboard"}
            </Button>

            <div className=" text-center pt-2">
              <p className="text-sm text-gray-500">
                Not registered yet?{" "}
                <Button
                  variant="link"
                  className="p-0 h-auto font-semibold text-[#492828] hover:text-[#792828]"
                  onClick={() => navigate("/register")}
                  type="button"
                >
                  Register here
                </Button>
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
