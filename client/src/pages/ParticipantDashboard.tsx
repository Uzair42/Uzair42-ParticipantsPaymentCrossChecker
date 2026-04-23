import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { clearParticipantSession, getParticipantSession } from "@/lib/participant-session";
import { Loader2, AlertCircle, CheckCircle2, Clock, LogOut, XCircle, MessageSquare, Mail, Bell } from "lucide-react";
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
  const messagesQuery = trpc.participant.getMessages.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId), refetchInterval: 30000 }
  );
  const markReadMutation = trpc.participant.markMessagesRead.useMutation();
  const pingActivityMutation = trpc.participant.pingActivity.useMutation();

  useEffect(() => {
    if (!participantId) return;
    
    // Ping on load
    pingActivityMutation.mutate({ participantId });

    // Ping every 30 seconds
    const interval = setInterval(() => {
      pingActivityMutation.mutate({ participantId });
    }, 30000);

    return () => clearInterval(interval);
  }, [participantId]);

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
  const messages = messagesQuery.data || [];
  const unreadCount = messages.filter((m) => !m.isRead).length;

  const handleMarkAllRead = async () => {
    if (!participantId) return;
    try {
      await markReadMutation.mutateAsync({ participantId });
      messagesQuery.refetch();
    } catch {
      toast.error("Failed to mark messages as read");
    }
  };

  function formatMessageTime(value?: string | Date) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 px-4 py-12">
      <div className="max-w-4xl mx-auto">
        {/* ──── Premium Header ──── */}
        <div className="mb-8 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-8 shadow-2xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(34,211,238,0.12)_0%,transparent_60%)] pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(168,85,247,0.08)_0%,transparent_50%)] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-purple-400/30 to-transparent" />

          <div className="relative z-10 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-cyan-400/70 mb-2">Welcome Back</p>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-1">{displayName}</h1>
              <p className="text-sm text-slate-400">Track your payment status and download your invitation card</p>
            </div>
            <Button
              variant="outline"
              onClick={handleLeave}
              className="border-white/15 bg-white/5 text-white hover:bg-white/10 backdrop-blur-sm"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>

          {/* ──── Admin Message Card (below name, inside header) ──── */}
          {paymentStatus?.adminNotes && (
            <div className="relative z-10 mt-6">
              <div
                className="relative rounded-xl overflow-hidden"
                style={{
                  background: paymentStatus.status === "rejected"
                    ? "linear-gradient(135deg, rgba(239,68,68,0.12) 0%, rgba(127,29,29,0.15) 100%)"
                    : paymentStatus.status === "approved"
                      ? "linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(6,78,59,0.15) 100%)"
                      : "linear-gradient(135deg, rgba(34,211,238,0.12) 0%, rgba(14,116,144,0.15) 100%)",
                }}
              >
                {/* Glowing top border */}
                <div
                  className="absolute top-0 left-0 right-0 h-[2px]"
                  style={{
                    background: paymentStatus.status === "rejected"
                      ? "linear-gradient(90deg, transparent, #ef4444, transparent)"
                      : paymentStatus.status === "approved"
                        ? "linear-gradient(90deg, transparent, #10b981, transparent)"
                        : "linear-gradient(90deg, transparent, #22d3ee, transparent)",
                  }}
                />

                <div className="p-5 flex items-start gap-4">
                  {/* Icon */}
                  <div
                    className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center shadow-lg"
                    style={{
                      background: paymentStatus.status === "rejected"
                        ? "linear-gradient(135deg, #dc2626, #991b1b)"
                        : paymentStatus.status === "approved"
                          ? "linear-gradient(135deg, #10b981, #047857)"
                          : "linear-gradient(135deg, #0891b2, #0e7490)",
                      boxShadow: paymentStatus.status === "rejected"
                        ? "0 0 20px rgba(239,68,68,0.3)"
                        : paymentStatus.status === "approved"
                          ? "0 0 20px rgba(16,185,129,0.3)"
                          : "0 0 20px rgba(34,211,238,0.3)",
                    }}
                  >
                    <MessageSquare className="h-5 w-5 text-white" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <p className="text-[10px] uppercase tracking-[0.2em] font-bold"
                        style={{
                          color: paymentStatus.status === "rejected" ? "#fca5a5"
                            : paymentStatus.status === "approved" ? "#6ee7b7"
                            : "#67e8f9"
                        }}
                      >
                        Message from Admin
                      </p>
                      <Mail className="h-3 w-3" style={{
                        color: paymentStatus.status === "rejected" ? "#fca5a5"
                          : paymentStatus.status === "approved" ? "#6ee7b7"
                          : "#67e8f9"
                      }} />
                    </div>
                    <p className="text-sm leading-relaxed text-white/85 whitespace-pre-wrap">{paymentStatus.adminNotes}</p>
                    {paymentStatus.verifiedAt && (
                      <p className="text-[10px] text-slate-500 mt-2">
                        {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(paymentStatus.verifiedAt))}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ──── Admin Messages Section ──── */}
        {messages.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Bell className="h-5 w-5 text-slate-700" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-900">Messages from Admin</h2>
                <Badge className="bg-slate-100 text-slate-600 text-xs">{messages.length}</Badge>
              </div>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAllRead}
                  disabled={markReadMutation.isPending}
                  className="text-xs text-cyan-700 hover:text-cyan-900 hover:bg-cyan-50"
                >
                  Mark all as read
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`relative rounded-xl overflow-hidden transition-all border ${
                    msg.isRead
                      ? "border-slate-200 bg-white shadow-sm"
                      : "border-cyan-200 bg-gradient-to-r from-cyan-50/80 to-white shadow-md"
                  }`}
                >
                  {/* Unread glow line */}
                  {!msg.isRead && (
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-400 via-cyan-500 to-transparent" />
                  )}

                  <div className="p-4 sm:p-5 flex items-start gap-4">
                    {/* Icon */}
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                        msg.isRead
                          ? "bg-slate-100 text-slate-500"
                          : "bg-gradient-to-br from-cyan-500 to-cyan-700 text-white shadow-md"
                      }`}
                      style={!msg.isRead ? { boxShadow: "0 0 16px rgba(34,211,238,0.25)" } : {}}
                    >
                      <MessageSquare className="h-4 w-4" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className={`text-sm font-bold truncate ${msg.isRead ? "text-slate-700" : "text-slate-900"}`}>
                          {msg.subject}
                        </h3>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {!msg.isRead && (
                            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                          )}
                          <span className="text-[10px] text-slate-400 whitespace-nowrap">
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                      <p className={`text-sm leading-relaxed whitespace-pre-wrap ${msg.isRead ? "text-slate-500" : "text-slate-700"}`}>
                        {msg.message}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
