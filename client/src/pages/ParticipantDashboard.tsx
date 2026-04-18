import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Loader2, Download, AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { InvitationCard } from "@/components/InvitationCard";

export default function ParticipantDashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [isDownloading, setIsDownloading] = useState(false);
  const [showInvitation, setShowInvitation] = useState(false);

  const profileQuery = trpc.participant.getProfile.useQuery();
  const paymentStatusQuery = trpc.participant.getPaymentStatus.useQuery();
  const invitationCardQuery = trpc.participant.getInvitationCard.useQuery();

  if (profileQuery.isLoading || paymentStatusQuery.isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const profile = profileQuery.data;
  const paymentStatus = paymentStatusQuery.data;
  const invitationCard = invitationCardQuery.data;

  // Auto-redirect to academic details registration if profile is missing
  if (!profile && profileQuery.isSuccess) {
    navigate("/register");
    return null;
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

  async function handleDownloadCard(format: "pdf" | "image") {
    setIsDownloading(true);
    try {
      // In a real app, this would trigger a download
      toast.success(`Card will be downloaded as ${format.toUpperCase()}!`);
    } catch (error) {
      toast.error("Failed to download card");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome, {user?.name}!</h1>
          <p className="text-gray-600">Track your payment status and download your invitation card</p>
        </div>

        {/* Profile Card */}
        {profile && (
          <Card className="border-0 shadow-lg mb-6">
            <CardHeader className="bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-t-lg">
              <CardTitle>Your Profile</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Roll Number</p>
                  <p className="text-lg font-bold text-gray-900">{profile.rollNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Semester</p>
                  <p className="text-lg font-bold text-gray-900">{profile.semester}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Shift</p>
                  <p className="text-lg font-bold text-gray-900 capitalize">{profile.shift}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment Status Card */}
        {paymentStatus ? (
          <Card className="border-0 shadow-lg mb-6">
            <CardHeader className="bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-t-lg">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Payment Status</CardTitle>
                  <CardDescription className="text-gray-300">Your payment verification status</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusIcon(paymentStatus.status)}
                  <Badge className={`${getStatusColor(paymentStatus.status)} capitalize`}>
                    {paymentStatus.status}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Payment Method</p>
                  <p className="text-lg font-bold text-gray-900">{paymentStatus.paymentMethod}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Account Name</p>
                  <p className="text-lg font-bold text-gray-900">{paymentStatus.accountName}</p>
                </div>
              </div>

              {paymentStatus.adminNotes && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-blue-900">
                    <strong>Admin Notes:</strong> {paymentStatus.adminNotes}
                  </p>
                </div>
              )}

              {paymentStatus.status === "pending" && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-yellow-900 mb-1">Pending Verification</p>
                    <p className="text-sm text-yellow-800">
                      Our admin team is reviewing your payment. You'll receive an email notification once verified.
                    </p>
                  </div>
                </div>
              )}

              {paymentStatus.status === "rejected" && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3 mb-6">
                  <XCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-900 mb-1">Payment Rejected</p>
                    <p className="text-sm text-red-800 mb-4">
                      Please review the admin notes above and resubmit your payment.
                    </p>
                    <Button
                      onClick={() => navigate("/submit-payment")}
                      className="bg-red-600 hover:bg-red-700 text-white text-sm"
                    >
                      Resubmit Payment
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-0 shadow-lg mb-6 border-l-4 border-l-yellow-500">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900 mb-2">No Payment Submitted Yet</p>
                  <p className="text-sm text-gray-600 mb-4">
                    You haven't submitted your payment yet. Please submit your payment details to proceed.
                  </p>
                  <Button
                    onClick={() => navigate("/submit-payment")}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Submit Payment Now
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Invitation Card Section */}
        {paymentStatus?.status === "approved" && invitationCard && (
          <Card className="border-0 shadow-lg border-l-4 border-l-green-500">
            <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white rounded-t-lg">
              <CardTitle>Your Invitation Card</CardTitle>
              <CardDescription className="text-green-100">
                Your payment has been verified! Download your invitation card.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-green-900">
                  Your invitation card is ready! Download it in your preferred format and present it at the event entrance.
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => handleDownloadCard("pdf")}
                  disabled={isDownloading}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download as PDF
                </Button>
                <Button
                  onClick={() => handleDownloadCard("image")}
                  disabled={isDownloading}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download as Image
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
