import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Loader2, CheckCircle2, XCircle, Clock, Eye } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"pending" | "approved" | "rejected" | undefined>();

  const paymentsQuery = trpc.admin.listPayments.useQuery({
    limit: 50,
    skip: 0,
    status: filterStatus,
  });

  const statsQuery = trpc.admin.getStats.useQuery();
  const approveMutation = trpc.admin.approvePayment.useMutation();
  const rejectMutation = trpc.admin.rejectPayment.useMutation();

  const selectedPayment = paymentsQuery.data?.payments.find(
    (p) => p._id?.toString() === selectedPaymentId
  );

  if (paymentsQuery.isLoading || statsQuery.isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = statsQuery.data?.stats;
  const payments = paymentsQuery.data?.payments || [];

  async function handleApprove(paymentId: string) {
    setIsProcessing(true);
    try {
      await approveMutation.mutateAsync({
        paymentId,
        adminNotes: "Payment verified by admin",
      });

      toast.success("Payment approved!", {
        description: "Invitation card generated and email sent to participant.",
      });

      paymentsQuery.refetch();
    } catch (error) {
      toast.error("Failed to approve payment");
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleReject(paymentId: string) {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    setIsProcessing(true);
    try {
      await rejectMutation.mutateAsync({
        paymentId,
        reason: rejectionReason,
      });

      toast.success("Payment rejected!", {
        description: "Participant has been notified.",
      });

      setSelectedPaymentId(null);
      setRejectionReason("");
      paymentsQuery.refetch();
    } catch (error) {
      toast.error("Failed to reject payment");
    } finally {
      setIsProcessing(false);
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "rejected":
        return <XCircle className="h-5 w-5 text-red-600" />;
      case "pending":
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Verify and manage payment submissions</p>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-0 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-semibold">Total Submissions</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalSubmissions}</p>
                  </div>
                  <div className="text-3xl text-gray-300">📊</div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg border-l-4 border-l-yellow-500">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-semibold">Pending</p>
                    <p className="text-2xl font-bold text-yellow-600">{stats.totalPending}</p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-600 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg border-l-4 border-l-green-500">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-semibold">Approved</p>
                    <p className="text-2xl font-bold text-green-600">{stats.totalApproved}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-600 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg border-l-4 border-l-red-500">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-semibold">Rejected</p>
                    <p className="text-2xl font-bold text-red-600">{stats.totalRejected}</p>
                  </div>
                  <XCircle className="h-8 w-8 text-red-600 opacity-20" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filter Buttons */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={filterStatus === undefined ? "default" : "outline"}
            onClick={() => setFilterStatus(undefined)}
            className={filterStatus === undefined ? "bg-purple-600 hover:bg-purple-700" : ""}
          >
            All
          </Button>
          <Button
            variant={filterStatus === "pending" ? "default" : "outline"}
            onClick={() => setFilterStatus("pending")}
            className={filterStatus === "pending" ? "bg-yellow-600 hover:bg-yellow-700" : ""}
          >
            Pending
          </Button>
          <Button
            variant={filterStatus === "approved" ? "default" : "outline"}
            onClick={() => setFilterStatus("approved")}
            className={filterStatus === "approved" ? "bg-green-600 hover:bg-green-700" : ""}
          >
            Approved
          </Button>
          <Button
            variant={filterStatus === "rejected" ? "default" : "outline"}
            onClick={() => setFilterStatus("rejected")}
            className={filterStatus === "rejected" ? "bg-red-600 hover:bg-red-700" : ""}
          >
            Rejected
          </Button>
        </div>

        {/* Payments Table */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-t-lg">
            <CardTitle>Payment Submissions</CardTitle>
            <CardDescription className="text-gray-300">
              Review and verify participant payments
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            {payments.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600">No payments found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Participant</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Roll Number</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Payment Method</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment._id?.toString()} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-semibold text-gray-900">{payment.user?.name || "N/A"}</p>
                            <p className="text-sm text-gray-600">{payment.user?.email}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-900">{payment.participant?.rollNumber}</td>
                        <td className="py-3 px-4 text-gray-900">{payment.paymentMethod}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(payment.status)}
                            <Badge className={getStatusColor(payment.status)}>
                              {payment.status}
                            </Badge>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => payment._id && setSelectedPaymentId(payment._id.toString())}
                            className="text-blue-600 hover:text-blue-700"
                          >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Detail Dialog */}
      <Dialog open={!!selectedPaymentId} onOpenChange={(open) => !open && setSelectedPaymentId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>Review and verify this payment submission</DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-6">
              {/* Participant Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Name</p>
                  <p className="font-semibold text-gray-900">{selectedPayment.user?.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Email</p>
                  <p className="font-semibold text-gray-900">{selectedPayment.user?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Roll Number</p>
                  <p className="font-semibold text-gray-900">{selectedPayment.participant?.rollNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Phone / WhatsApp</p>
                  <p className="font-semibold text-gray-900">{selectedPayment.participant?.phone || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Semester</p>
                  <p className="font-semibold text-gray-900">{selectedPayment.participant?.semester}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Shift</p>
                  <p className="font-semibold text-gray-900 capitalize">{selectedPayment.participant?.shift}</p>
                </div>
              </div>

              {/* Payment Info */}
              <div className="border-t pt-4">
                <p className="font-semibold text-gray-900 mb-3">Payment Information</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 font-semibold mb-1">Payment Method</p>
                    <p className="font-semibold text-gray-900">{selectedPayment.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 font-semibold mb-1">Account Name</p>
                    <p className="font-semibold text-gray-900">{selectedPayment.accountName}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600 font-semibold mb-1">Account Number / Transaction ID</p>
                    <p className="font-semibold text-gray-900">{selectedPayment.accountNumber}</p>
                  </div>
                </div>
              </div>

              {/* Screenshot */}
              <div className="border-t pt-4">
                <p className="font-semibold text-gray-900 mb-3">Transaction Screenshot</p>
                <div className="bg-gray-50 flex justify-center p-2 rounded-lg border border-gray-300">
                   <img
                     src={selectedPayment.screenshotUrl}
                     alt="Transaction screenshot"
                     className="w-full max-h-[600px] object-contain rounded"
                   />
                </div>
              </div>

              {/* Action Buttons */}
              {selectedPayment.status === "pending" && (
                <div className="border-t pt-4 space-y-3">
                  <Button
                    onClick={() => selectedPayment._id && handleApprove(selectedPayment._id.toString())}
                    disabled={isProcessing}
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Approve Payment
                      </>
                    )}
                  </Button>

                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">
                      Rejection Reason (if rejecting)
                    </label>
                    <Textarea
                      placeholder="Explain why this payment is being rejected..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="mb-2"
                    />
                    <Button
                      onClick={() => selectedPayment._id && handleReject(selectedPayment._id.toString())}
                      disabled={isProcessing}
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject Payment
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
