import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { getParticipantSession } from "@/lib/participant-session";
import { Loader2, Upload, AlertCircle, CheckCircle2, ImagePlus, Sparkles } from "lucide-react";

const digitalPaymentSchema = z.object({
  paymentType: z.literal("digital"),
  accountName: z.string().min(1, "Account name is required"),
  accountNumber: z.string().min(1, "Account number is required"),
  paymentMethod: z.enum(["JazzCash", "EasyPaisa", "Allied Bank", "Other"]),
  screenshot: z.instanceof(File).refine((file) => file.size <= 5 * 1024 * 1024, {
    message: "File size must be less than 5MB",
  }),
});

const cashPaymentSchema = z.object({
  paymentType: z.literal("cash"),
  crGrType: z.enum(["CR-2", "CR-4", "CR-6", "CR-8", "GR-2", "GR-4", "GR-6", "GR-8", "ADP"]),
  recipientName: z.string().min(1, "Please enter the recipient's name"),
});

const paymentSchema = z.union([digitalPaymentSchema, cashPaymentSchema]);

type PaymentFormData = z.infer<typeof paymentSchema>;

function readFileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result !== "string") {
        reject(new Error("Unable to read screenshot"));
        return;
      }

      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(new Error("Unable to read screenshot"));
    reader.readAsDataURL(file);
  });
}

export default function SubmitPayment() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStage, setUploadStage] = useState<"idle" | "preparing" | "encoding" | "uploading" | "complete">("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<"digital" | "cash">("digital");
  const [, navigate] = useLocation();
  const submitPaymentMutation = trpc.participant.submitPayment.useMutation();
  const participantSession = getParticipantSession();

  const form = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: paymentType === "digital" ? {
      paymentType: "digital",
      accountName: "",
      accountNumber: "",
      paymentMethod: "Allied Bank",
    } : {
      paymentType: "cash",
      crGrType: "CR-2",
      recipientName: "",
    },
  });
  const screenshotFile = form.watch("screenshot");

  // Reset form when payment type changes
  useEffect(() => {
    if (paymentType === "digital") {
      form.reset({
        paymentType: "digital",
        accountName: "",
        accountNumber: "",
        paymentMethod: "Allied Bank",
      } as any);
    } else {
      form.reset({
        paymentType: "cash",
        crGrType: "CR-2",
        recipientName: "",
      } as any);
    }
  }, [paymentType, form]);

  useEffect(() => {
    if (!screenshotFile) {
      setPreviewUrl(null);
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(screenshotFile);
    setPreviewUrl(nextPreviewUrl);

    return () => URL.revokeObjectURL(nextPreviewUrl);
  }, [screenshotFile]);

  useEffect(() => {
    if (!isSubmitting) {
      if (uploadStage !== "complete") {
        setUploadStage("idle");
      }
      return;
    }

    setUploadStage("preparing");
    const preparingTimer = window.setTimeout(() => setUploadStage("encoding"), 650);
    const encodingTimer = window.setTimeout(() => setUploadStage("uploading"), 1450);

    return () => {
      window.clearTimeout(preparingTimer);
      window.clearTimeout(encodingTimer);
    };
  }, [isSubmitting, uploadStage]);

  const uploadProgress = useMemo(() => {
    switch (uploadStage) {
      case "preparing":
        return 28;
      case "encoding":
        return 61;
      case "uploading":
        return 88;
      case "complete":
        return 100;
      default:
        return 0;
    }
  }, [uploadStage]);

  async function onSubmit(data: PaymentFormData) {
    if (!participantSession?.participantId) {
      toast.error("Please register first");
      navigate("/register");
      return;
    }

    setIsSubmitting(true);
    let shouldDelayReset = false;
    try {
      if (data.paymentType === "digital") {
        const base64 = await readFileAsBase64(data.screenshot);
        const result = await submitPaymentMutation.mutateAsync({
          participantId: participantSession.participantId,
          accountName: data.accountName,
          accountNumber: data.accountNumber,
          paymentMethod: data.paymentMethod,
          screenshotBase64: base64,
          screenshotFileName: data.screenshot.name,
        });

        if (result.success) {
          shouldDelayReset = true;
          setUploadStage("complete");
          toast.success("Payment submitted successfully!", {
            description: "Waiting for admin verification...",
          });
          window.setTimeout(() => navigate("/dashboard"), 700);
          return;
        }

        toast.error(result.error || "Payment submission failed");
      } else {
        // Cash payment submission - send to backend
        const result = await submitPaymentMutation.mutateAsync({
          participantId: participantSession.participantId,
          accountName: data.recipientName,
          accountNumber: data.crGrType,
          paymentMethod: "Cash",
          screenshotBase64: "",
          screenshotFileName: "",
        });

        if (result.success) {
          shouldDelayReset = true;
          setUploadStage("complete");
          toast.success("Cash payment submitted successfully!", {
            description: "Waiting for admin approval...",
          });
          window.setTimeout(() => navigate("/dashboard"), 700);
          return;
        }

        toast.error(result.error || "Payment submission failed");
      }
    } catch (error) {
      toast.error("Payment submission failed", {
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      window.setTimeout(() => {
        setIsSubmitting(false);
      }, shouldDelayReset ? 700 : 0);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Validate your Payment</h1>
          <p className="text-gray-600">Choose your payment method and submit details</p>
          {participantSession && (
            <p className="text-sm text-gray-500 mt-2">
              Submitting for {participantSession.name} ({participantSession.rollNumber})
            </p>
          )}
        </div>

        {/* Payment Type Selection */}
        <Card className="mb-6 border-purple-200 bg-purple-50">
          <CardContent className="pt-6">
            <p className="text-sm font-semibold text-gray-700 mb-3">Select Payment Method</p>
            <RadioGroup value={paymentType} onValueChange={(value) => setPaymentType(value as "digital" | "cash")}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="digital" id="digital-payment" />
                <label htmlFor="digital-payment" className="text-sm font-medium text-gray-700 cursor-pointer">
                  Digital Payment (Bank Transfer / Mobile Wallet)
                </label>
              </div>
              <div className="flex items-center space-x-2 mt-2">
                <RadioGroupItem value="cash" id="cash-payment" />
                <label htmlFor="cash-payment" className="text-sm font-medium text-gray-700 cursor-pointer">
                  Cash Payment (Hand Over)
                </label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Info Alert */}
        <Card className="border-blue-200 bg-blue-50 mb-6">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-blue-900 mb-1">
                  {paymentType === "digital" ? "Digital Payment Instructions" : "Cash Payment Instructions"}
                </p>
                {paymentType === "digital" ? (
                  <p className="text-sm text-blue-800">
                    Send your payment to the Allied Bank account provided. Then upload a screenshot of the transaction along with your account details for verification.
                  </p>
                ) : (
                  <p className="text-sm text-blue-800">
                    Select your class representative or Girls representative, and the cash amount. Hand over the cash to the selected person and submit this form for record.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Form Card */}
        <Card className="py-0 border-0 shadow-lg">
          <CardHeader className="py-2 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-t-lg">
            <CardTitle>{paymentType === "digital" ? "Digital Payment Details" : "Cash Payment Details"}</CardTitle>
            <CardDescription className="text-gray-300">
              {paymentType === "digital" ? "Provide your payment information for verification" : "Confirm who you are handing over the cash to"}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {paymentType === "digital" ? (
                  <>
                    {/* DIGITAL PAYMENT FORM */}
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
                            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_48%,#f5f3ff_100%)]">
                              <div className="border-b border-slate-200 px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg">
                                    {value ? (
                                      <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                                    ) : (
                                      <ImagePlus className="h-5 w-5" />
                                    )}
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-slate-900">
                                      {value ? "Screenshot attached" : "Attach payment proof"}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      Add a clean screenshot so admin can verify quickly.
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="p-5">
                                <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white/70 p-6 text-center transition-colors hover:border-violet-500">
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
                                  <label htmlFor="screenshot-upload" className="block cursor-pointer">
                                    <Upload className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                                    <p className="text-sm font-semibold text-slate-700">
                                      {value?.name || "Click to choose screenshot"}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">PNG, JPG, WebP up to 5MB</p>
                                  </label>
                                </div>

                                {(previewUrl || isSubmitting) && (
                                  <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                    <div className="grid gap-4 md:grid-cols-[0.85fr_1.15fr]">
                                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                                        {previewUrl ? (
                                          <img
                                            src={previewUrl}
                                            alt="Screenshot preview"
                                            className={`h-52 w-full object-cover ${
                                              isSubmitting ? "animate-pulse" : ""
                                            }`}
                                          />
                                        ) : (
                                          <div className="flex h-52 items-center justify-center text-slate-400">
                                            <ImagePlus className="h-8 w-8" />
                                          </div>
                                        )}
                                      </div>

                                      <div className="space-y-4">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                          <Sparkles className="h-4 w-4 text-violet-600" />
                                          Upload status
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                                          <div
                                            className="h-full rounded-full bg-[linear-gradient(90deg,#173f31_0%,#059669_52%,#7c3aed_100%)] transition-all duration-500"
                                            style={{ width: `${uploadProgress}%` }}
                                          />
                                        </div>
                                        <div className="grid gap-2 text-sm text-slate-600">
                                          <div className={uploadStage === "preparing" ? "font-semibold text-slate-900" : ""}>Preparing secure proof package</div>
                                          <div className={uploadStage === "encoding" ? "font-semibold text-slate-900" : ""}>Encoding screenshot for upload</div>
                                          <div className={uploadStage === "uploading" ? "font-semibold text-slate-900" : ""}>Sending to verification queue</div>
                                          <div className={uploadStage === "complete" ? "font-semibold text-emerald-700" : ""}>Ready for admin review</div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                ) : (
                  <>
                    {/* CASH PAYMENT FORM */}
                    {/* CR/GR Type Selection */}
                    <FormField
                      control={form.control}
                      name="crGrType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-semibold">Select Semester Level</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                                <SelectValue placeholder="Select CR/GR and semester" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <div className="py-1">
                                <p className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase">Class Representative</p>
                                <SelectItem value="CR-2">CR - 2nd Semester</SelectItem>
                                <SelectItem value="CR-4">CR - 4th Semester</SelectItem>
                                <SelectItem value="CR-6">CR - 6th Semester</SelectItem>
                                <SelectItem value="CR-8">CR - 8th Semester</SelectItem>
                                <SelectItem value="CR-ADP">CR - ADP Semester</SelectItem>
                              </div>
                              <div className="py-1">
                                <p className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase">Grade Representative</p>
                                <SelectItem value="GR-2">GR - 2nd Semester</SelectItem>
                                <SelectItem value="GR-4">GR - 4th Semester</SelectItem>
                                <SelectItem value="GR-6">GR - 6th Semester</SelectItem>
                                <SelectItem value="GR-8">GR - 8th Semester</SelectItem>
                                <SelectItem value="GR-ADP">GR - ADP Semester</SelectItem>
                              </div>
                              <div className="py-1">
                                <p className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase">Other</p>
                                <SelectItem value="ADP">Party Organizer Group</SelectItem>
                              </div>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Submit To Selection */}
                    <FormField
                      control={form.control}
                      name="recipientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-semibold">Recipient's Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter the name of person receiving the cash (CR/GR/Faculty/etc.)"
                              {...field}
                              className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Cash Payment Info */}
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <p className="text-sm text-amber-900">
                        <strong>Important:</strong> Enter the full name of the person (CR, GR, Party Organizer, etc.) you will be handing over the cash to. Admin will review and approve your submission.
                      </p>
                    </div>
                  </>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-gradient-to-r from-[#173f31] via-emerald-600 to-violet-700 py-2 font-semibold text-white transition-all duration-200 hover:from-[#0f2b21] hover:via-emerald-700 hover:to-violet-800"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {uploadStage === "complete" ? "Redirecting..." : "Submitting..."}
                    </>
                  ) : (
                    `Submit ${paymentType === "digital" ? "Digital" : "Cash"} Payment`
                  )}
                </Button>

                {/* Info Box */}
                <div className="my-3 bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-900">
                    {paymentType === "digital" ? (
                      <>
                        <strong>What happens next:</strong> Our admin team will verify your payment against the bank records and notify you via email once approved.
                      </>
                    ) : (
                      <>
                        <strong>What happens next:</strong> Your cash submission will be recorded and the recipient will issue a receipt. Keep your receipt for records.
                      </>
                    )}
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
