import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { getParticipantSession } from "@/lib/participant-session";
import { Loader2, Upload, AlertCircle } from "lucide-react";

const paymentSchema = z.object({
  accountName: z.string().min(1, "Account name is required"),
  accountNumber: z.string().min(1, "Account number is required"),
  paymentMethod: z.enum(["JazzCash", "EasyPaisa", "Allied Bank", "Other"]),
  screenshot: z.instanceof(File).refine((file) => file.size <= 5 * 1024 * 1024, {
    message: "File size must be less than 5MB",
  }),
});

type PaymentFormData = z.infer<typeof paymentSchema>;

export default function SubmitPayment() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, navigate] = useLocation();
  const submitPaymentMutation = trpc.participant.submitPayment.useMutation();
  const participantSession = getParticipantSession();

  const form = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      accountName: "",
      accountNumber: "",
      paymentMethod: "Allied Bank",
    },
  });

  async function onSubmit(data: PaymentFormData) {
    if (!participantSession?.participantId) {
      toast.error("Please register first");
      navigate("/register");
      return;
    }

    setIsSubmitting(true);
    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string).split(",")[1];

        const result = await submitPaymentMutation.mutateAsync({
          participantId: participantSession.participantId,
          accountName: data.accountName,
          accountNumber: data.accountNumber,
          paymentMethod: data.paymentMethod,
          screenshotBase64: base64,
          screenshotFileName: data.screenshot.name,
        });

        if (result.success) {
          toast.success("Payment submitted successfully!", {
            description: "Admins will verify your payment shortly.",
          });
          navigate("/dashboard");
        } else {
          toast.error(result.error || "Payment submission failed");
        }
      };
      reader.readAsDataURL(data.screenshot);
    } catch (error) {
      toast.error("Payment submission failed", {
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit Payment</h1>
          <p className="text-gray-600">Upload your transaction screenshot and payment details</p>
          {participantSession && (
            <p className="text-sm text-gray-500 mt-2">
              Submitting for {participantSession.name} ({participantSession.rollNumber})
            </p>
          )}
        </div>

        {/* Info Alert */}
        <Card className="border-blue-200 bg-blue-50 mb-6">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-blue-900 mb-1">Payment Instructions</p>
                <p className="text-sm text-blue-800">
                  Send your payment to the Allied Bank account provided. Then upload a screenshot of the transaction along with your account details for verification.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Form Card */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-t-lg">
            <CardTitle>Payment Details</CardTitle>
            <CardDescription className="text-gray-300">
              Provide your payment information for verification
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Payment Method */}
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Payment Method</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                            <SelectValue placeholder="Select payment method" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="JazzCash">JazzCash</SelectItem>
                          <SelectItem value="EasyPaisa">EasyPaisa</SelectItem>
                          <SelectItem value="Allied Bank">Allied Bank</SelectItem>
                          <SelectItem value="Other">Other Pakistani Bank</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Account Name */}
                <FormField
                  control={form.control}
                  name="accountName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Account Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Name on the account"
                          {...field}
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Account Number */}
                <FormField
                  control={form.control}
                  name="accountNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Account Number / IBAN</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., 12345-6789012-3 or IBAN"
                          {...field}
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Screenshot Upload */}
                <FormField
                  control={form.control}
                  name="screenshot"
                  render={({ field: { value, onChange, ...field } }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-semibold">Transaction Screenshot</FormLabel>
                      <FormControl>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-500 transition-colors cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) onChange(file);
                            }}
                            {...field}
                            className="hidden"
                            id="screenshot-upload"
                          />
                          <label htmlFor="screenshot-upload" className="cursor-pointer block">
                            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-gray-700">
                              {value?.name || "Click to upload or drag and drop"}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">PNG, JPG, WebP up to 5MB</p>
                          </label>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-semibold py-2 rounded-lg transition-all duration-200"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Payment"
                  )}
                </Button>

                {/* Info Box */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-900">
                    <strong>What happens next:</strong> Our admin team will verify your payment against the bank records and notify you via email once approved.
                  </p>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
