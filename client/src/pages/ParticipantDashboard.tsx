import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { clearParticipantSession, getParticipantSession } from "@/lib/participant-session";
import { Loader2, AlertCircle, CheckCircle2, Clock, LogOut, XCircle } from "lucide-react";
import { useLocation } from "wouter";
import { InvitationCard } from "@/components/InvitationCard";

export default function ParticipantDashboard() {
  const [, navigate] = useLocation();
  const [participantSession, setParticipantSession] = useState(() => getParticipantSession());
  const participantId = participantSession?.participantId;

  useEffect(() => {
    if (!participantId) {
      navigate("/participant-login", { replace: true });
    }
  }, [participantId, navigate]);

  const profileQuery = trpc.participant.getProfile.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId) }
  );
  const paymentStatusQuery = trpc.participant.getPaymentStatus.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId) }
  );
  const invitationCardQuery = trpc.participant.getInvitationCard.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId) }
  );

  if (!participantId) {
    return null;
  }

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
  const displayName = profile?.name || participantSession?.name || "Participant";

  const handleLeave = () => {
    clearParticipantSession();
    setParticipantSession(null);
    navigate("/");
  };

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

  if (!profile && profileQuery.isSuccess) {
    toast.error("Participant record not found");
    clearParticipantSession();
    navigate("/register", { replace: true });
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome, {displayName}!</h1>
            <p className="text-gray-600">Track your payment status and download your invitation card</p>
          </div>
          <Button variant="outline" onClick={handleLeave} className="text-gray-600">
            <LogOut className="w-4 h-4 mr-2" />
            Logout 
          </Button>
        </div>

        {profile && (
          <Card className="border-5 my-5 py-0 shadow-lg mb-6 border-l-4 ">
            <CardHeader className="my-0 py-2 bg-gradient-to-r from-[#492828] to-[#5C6F2B] text-white rounded-t-lg">
              <CardTitle className="">Your Profile</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 py-2">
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

        {paymentStatus ? (
          <Card className=" py-0 border-0 shadow-lg mb-6">
            <CardHeader className="py-2 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-t-lg">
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
            <CardContent className=" pt-6">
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

              {paymentStatus.duplicateReview?.hasConflict && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3 mb-6">
                  <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900 mb-1">Duplicate Roll Number Under Review</p>
                    <p className="text-sm text-amber-800">
                      Another participant record is using this same roll number. Admin will review both records and reject the fake one before any invitation card can be issued.
                    </p>
                  </div>
                </div>
              )}

              {paymentStatus.status === "pending" && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-yellow-900 mb-1">Pending Verification</p>
                    <p className="text-sm text-yellow-800">
                      Our admin team is reviewing your payment. Check back here for updates.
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
                      Resubmit Payment Details
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className=" border-0 shadow-lg mb-6 border-l-4 border-l-yellow-500">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900 mb-2">No Payment Submitted Yet</p>
                  <p className="text-sm text-gray-600 mb-4">
                    You have not submitted your payment yet. Please submit your payment details to proceed.
                  </p>
                  <Button
                    onClick={() => navigate("/submit-payment")}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Submit Payment Details 
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {paymentStatus?.status === "approved" && invitationCard && (
          <Card className="py-0 border-0 shadow-lg border-l-4 border-l-green-500">
            <CardHeader className=" py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-t-lg">
              <CardTitle>Your Invitation Card</CardTitle>
              <CardDescription className="text-green-100">
                Your payment details have been verified. Download your invitation card.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 text-center">
                <p className="text-sm text-green-900 font-medium">
                  Your official ticket is active and ready for offline use.
                </p>
              </div>

              <div className=" mt-8 flex justify-center w-full">
                <InvitationCard
                  participantName={displayName}
                  participantEmail={profile?.email || ""}
                  rollNumber={profile?.rollNumber || ""}
                  semester={profile?.semester || ""}
                  shift={profile?.shift || ""}
                  qrCodeValue={invitationCard.qrCodeData}
                  eventCode={invitationCard.eventCode}
                  eventTitle={invitationCard.eventTitle}
                  eventSubtitle={invitationCard.eventSubtitle}
                  eventDate={invitationCard.eventDate}
                  eventTime={invitationCard.eventTime}
                  venue={invitationCard.venue}
                  expiresAt={invitationCard.expiresAt}
                  instructions={invitationCard.instructions}
                  contactInfo={invitationCard.contactInfo}
                />
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
