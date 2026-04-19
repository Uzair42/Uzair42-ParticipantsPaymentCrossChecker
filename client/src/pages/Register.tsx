import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { saveParticipantSession } from "@/lib/participant-session";
import {  CheckCircle2, Loader2 } from "lucide-react";
import BuildingIcon from "@/components/ui/BuildingIcon";

const registrationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  rollNumber: z.string().min(1, "Roll number is required"),
  semester: z.enum(["2", "4", "6", "8", "ADP"]),
  shift: z.enum(["morning", "evening"]),
});

type RegistrationFormData = z.infer<typeof registrationSchema>;

export default function Register() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, navigate] = useLocation();
  const registerMutation = trpc.auth.participantRegister.useMutation();

  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      rollNumber: "",
      semester: "2",
      shift: "morning",
    },
  });

  async function onSubmit(data: RegistrationFormData) {
    setIsSubmitting(true);
    try {
      const result = await registerMutation.mutateAsync(data);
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

      if (result.success) {
        toast.success("Registration successful!", {
          description: result.requiresManualReview
            ? result.message
            : "You can now submit your payment.",
        });
      } else {
        toast.info(result.error || "Already registered");
      }

      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error("Registration failed", {
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-r from-[#492828] to-[#5C6F2B] bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className=" w-30 h-30 inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-green-400 to-blue-700 rounded-2xl mb-4">
            <BuildingIcon className=" animate-pulse w-26 h-26 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Participants Registration</h1>
          <p className="text-gray-600">Complete your profile to participate in the event</p>
        </div>

        <Card className="py-0 border-0 shadow-lg shadow-slate-300">
          <CardHeader className=" bg-gradient-to-r from-[#492828] to-[#5C6F2B]   text-white rounded-t-lg">
            <CardTitle className="py-2  text-center">Participant Details</CardTitle>
            <CardDescription className="text-center text-gray-300 py-2">
              No login required, just fill in your details below
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Full Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Husnain Haider"
                          {...field}
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Email Address</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="e.g., haider@example.com"
                          {...field}
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Phone Number</FormLabel>
                      <FormControl>
                        <Input
                          type="tel"
                          placeholder="e.g., 03001234567"
                          {...field}
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="rollNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Roll Number</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., 22024156-037"
                          {...field}
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="semester"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Semester</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                            <SelectValue placeholder="Select semester" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="2">2nd Semester</SelectItem>
                          <SelectItem value="4">4th Semester</SelectItem>
                          <SelectItem value="6">6th Semester</SelectItem>
                          <SelectItem value="8">8th Semester</SelectItem>
                          <SelectItem value="ADP">ADP</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="shift"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Shift</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                            <SelectValue placeholder="Select shift" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="evening">Evening</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className=" w-full bg-gradient-to-r from-[#492828] to-[#5C6F2B] hover:from-[#5C6F2B] hover:to-[#5C6F2B] text-white font-semibold my-6 rounded-lg transition-all duration-200"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    "Complete Registration"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
