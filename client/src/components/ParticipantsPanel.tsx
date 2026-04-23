import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Loader2,
  Trash2,
  Edit2,
  Eye,
  RefreshCw,
  Send,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Circle,
  Mail,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface ParticipantPayment {
  _id?: string;
  status: "pending" | "approved" | "rejected";
  paymentMethod: string;
  adminNotes?: string;
  createdAt: Date;
  verifiedAt?: Date;
}

interface ParticipantCard {
  _id?: string;
  eventTitle: string;
  eventCode: string;
  venue: string;
  cardGeneratedAt: Date;
  downloadedAt?: Date;
}

interface Participant {
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  rollNumber: string;
  semester: string;
  shift: string;
  isBlocked?: boolean;
  lastActiveAt?: Date;
  createdAt?: Date;
  user?: {
    name?: string;
    email?: string;
    lastSignedIn?: Date;
  };
  payment?: ParticipantPayment | null;
  card?: ParticipantCard | null;
  [key: string]: any;
}

interface ParticipantsPanelProps {
  participants: Participant[];
  isLoading: boolean;
  onDelete: (participantId: string) => Promise<void>;
  onEdit: (participantId: string, updates: any) => Promise<void>;
  onRefreshCard?: (paymentId: string) => Promise<void>;
  onSendMessage?: (participantId: string, subject: string, message: string) => Promise<void>;
  processingIds: Set<string>;
}

function formatDateTime(value?: string | Date) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function isOnlineRecently(date?: Date): boolean {
  if (!date) return false;
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  return diff < 60 * 1000; // 1 minute
}

function getTimeSince(date?: Date): string {
  if (!date) return "Never";
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function ParticipantsPanel({
  participants,
  isLoading,
  onDelete,
  onEdit,
  onRefreshCard,
  onSendMessage,
  processingIds,
}: ParticipantsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Participant>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [messageDialogId, setMessageDialogId] = useState<string | null>(null);
  const [messageSubject, setMessageSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"all" | "approved" | "pending" | "rejected" | "no-payment">("all");

  const filteredParticipants = participants.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (filterStatus === "all") return true;
    if (filterStatus === "no-payment") return !p.payment;
    return p.payment?.status === filterStatus;
  });

  const handleEditStart = (participant: Participant) => {
    if (participant._id) {
      setEditingId(participant._id);
      setEditForm(participant);
    }
  };

  const handleEditSave = async () => {
    if (!editingId) return;

    try {
      const updates: any = {};
      const orig = participants.find((p) => p._id === editingId);
      if (editForm.name && editForm.name !== orig?.name) updates.name = editForm.name;
      if (editForm.email && editForm.email !== orig?.email) updates.email = editForm.email;
      if (editForm.phone !== undefined && editForm.phone !== orig?.phone) updates.phone = editForm.phone;
      if (editForm.rollNumber && editForm.rollNumber !== orig?.rollNumber) updates.rollNumber = editForm.rollNumber;
      if (editForm.semester && editForm.semester !== orig?.semester) updates.semester = editForm.semester;
      if (editForm.shift && editForm.shift !== orig?.shift) updates.shift = editForm.shift;

      if (Object.keys(updates).length === 0) {
        toast.info("No changes made");
        setEditingId(null);
        return;
      }

      await onEdit(editingId, updates);
      setEditingId(null);
      setEditForm({});
      toast.success("Participant updated successfully");
    } catch (error: any) {
      toast.error(error?.message || "Failed to update participant");
    }
  };

  const handleDeleteClick = async (participantId: string) => {
    if (window.confirm("Are you sure you want to delete this participant?")) {
      try {
        await onDelete(participantId);
      } catch (error: any) {
        toast.error(error?.message || "Failed to delete participant");
      }
    }
  };

  const handleSendMessage = async () => {
    if (!messageDialogId || !messageSubject.trim() || !messageBody.trim()) {
      toast.error("Please fill in both subject and message");
      return;
    }

    setSendingMessage(true);
    try {
      await onSendMessage?.(messageDialogId, messageSubject.trim(), messageBody.trim());
      toast.success("Message sent successfully!");
      setMessageDialogId(null);
      setMessageSubject("");
      setMessageBody("");
    } catch (error: any) {
      toast.error(error?.message || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const openMessageDialog = (participant: Participant) => {
    setMessageDialogId(participant._id || null);
    const isRejected = participant.payment?.status === "rejected";
    setMessageSubject(
      isRejected
        ? "Regarding Your Payment Status – Action Required"
        : "Message from Event Admin"
    );
    setMessageBody(
      isRejected
        ? `Dear ${participant.name},\n\nYour recent payment submission was not approved.\n\nReason: ${participant.payment?.adminNotes || "Please contact the event desk for details."}\n\nPlease review and resubmit your payment to secure your spot.\n\nThank you.`
        : ""
    );
  };

  const getStatusBadge = (payment?: ParticipantPayment | null) => {
    if (!payment) return <Badge className="bg-slate-100 text-slate-600 border border-slate-200">No Payment</Badge>;
    switch (payment.status) {
      case "approved":
        return <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200"><CheckCircle2 className="h-3 w-3 mr-1" />Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-800 border border-red-200"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      case "pending":
        return <Badge className="bg-amber-100 text-amber-800 border border-amber-200"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      default:
        return null;
    }
  };

  const messageParticipant = messageDialogId ? participants.find((p) => p._id === messageDialogId) : null;

  // Stat counters
  const approvedCount = participants.filter((p) => p.payment?.status === "approved").length;
  const pendingCount = participants.filter((p) => p.payment?.status === "pending").length;
  const rejectedCount = participants.filter((p) => p.payment?.status === "rejected").length;
  const noPaymentCount = participants.filter((p) => !p.payment).length;

  return (
    <div className="space-y-4">
      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <button onClick={() => setFilterStatus("all")} className={`rounded-xl p-3 text-left transition-all border ${filterStatus === "all" ? "border-emerald-400 bg-emerald-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total</p>
          <p className="text-2xl font-black text-slate-900">{participants.length}</p>
        </button>
        <button onClick={() => setFilterStatus("approved")} className={`rounded-xl p-3 text-left transition-all border ${filterStatus === "approved" ? "border-emerald-400 bg-emerald-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Approved</p>
          <p className="text-2xl font-black text-emerald-700">{approvedCount}</p>
        </button>
        <button onClick={() => setFilterStatus("pending")} className={`rounded-xl p-3 text-left transition-all border ${filterStatus === "pending" ? "border-amber-400 bg-amber-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Pending</p>
          <p className="text-2xl font-black text-amber-700">{pendingCount}</p>
        </button>
        <button onClick={() => setFilterStatus("rejected")} className={`rounded-xl p-3 text-left transition-all border ${filterStatus === "rejected" ? "border-red-400 bg-red-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-red-600">Rejected</p>
          <p className="text-2xl font-black text-red-700">{rejectedCount}</p>
        </button>
        <button onClick={() => setFilterStatus("no-payment")} className={`rounded-xl p-3 text-left transition-all border ${filterStatus === "no-payment" ? "border-slate-400 bg-slate-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">No Payment</p>
          <p className="text-2xl font-black text-slate-600">{noPaymentCount}</p>
        </button>
      </div>

      {/* Search */}
      <div>
        <Input
          placeholder="Search by name, roll number, or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-10"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600 mr-2" />
          <p className="text-slate-600">Loading participants...</p>
        </div>
      ) : filteredParticipants.length > 0 ? (
        <div className="space-y-2 overflow-y-auto pr-1">
          {filteredParticipants.map((participant) => {
            const id = participant._id || "";
            const isExpanded = expandedId === id;
            const activeDate = participant.lastActiveAt || participant.user?.lastSignedIn;
            const online = isOnlineRecently(activeDate);

            return (
              <div
                key={id}
                className={`rounded-xl border transition-all overflow-hidden ${
                  isExpanded
                    ? "border-emerald-300 bg-white shadow-md"
                    : "border-slate-200 bg-slate-50/80 hover:bg-white hover:shadow-sm"
                }`}
              >
                {/* Collapsed row */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {/* Online indicator */}
                    <div className="relative flex-shrink-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${online ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                        {participant.name.charAt(0).toUpperCase()}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${online ? "bg-emerald-500" : "bg-slate-400"}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-900 truncate">{participant.name}</p>
                        {participant.isBlocked && <Badge className="bg-red-100 text-red-800 text-[10px]">🚫</Badge>}
                      </div>
                      <p className="text-xs text-slate-500 truncate">{participant.rollNumber} • {participant.semester}th Sem • <span className="capitalize">{participant.shift}</span></p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    {getStatusBadge(participant.payment)}

                    {participant.card && (
                      <Badge className="bg-purple-100 text-purple-800 border border-purple-200 text-[10px]">
                        <CreditCard className="h-3 w-3 mr-0.5" />Card
                      </Badge>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setExpandedId(isExpanded ? null : id)}
                      className="h-8 w-8 p-0"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-gradient-to-b from-slate-50 to-white">
                    <div className="p-4 space-y-4">
                      {/* Info Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="rounded-lg border border-slate-200 bg-white p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email</p>
                          <p className="text-sm font-medium text-slate-900 truncate mt-0.5">{participant.email}</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-white p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Phone</p>
                          <p className="text-sm font-medium text-slate-900 mt-0.5">{participant.phone || "N/A"}</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-white p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Last Active</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Circle className={`h-2 w-2 fill-current ${online ? "text-emerald-500 animate-pulse" : "text-slate-400"}`} />
                            <p className={`text-sm font-medium ${online ? "text-emerald-700" : "text-slate-600"}`}>
                              {online ? "Active Now" : getTimeSince(activeDate)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Payment Info */}
                      {participant.payment && (
                        <div className={`rounded-lg border p-3 ${
                          participant.payment.status === "approved" ? "border-emerald-200 bg-emerald-50/50" :
                          participant.payment.status === "rejected" ? "border-red-200 bg-red-50/50" :
                          "border-amber-200 bg-amber-50/50"
                        }`}>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Payment Details</p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                            <div>
                              <span className="text-xs text-slate-500">Method</span>
                              <p className="font-semibold text-slate-800">{participant.payment.paymentMethod}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Status</span>
                              <p className="font-semibold text-slate-800 capitalize">{participant.payment.status}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Submitted</span>
                              <p className="font-semibold text-slate-800">{formatDateTime(participant.payment.createdAt)}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Verified</span>
                              <p className="font-semibold text-slate-800">{formatDateTime(participant.payment.verifiedAt)}</p>
                            </div>
                          </div>
                          {participant.payment.adminNotes && (
                            <div className="mt-2 pt-2 border-t border-current/10">
                              <span className="text-xs text-slate-500">Admin Notes</span>
                              <p className="text-sm text-slate-700 italic">"{participant.payment.adminNotes}"</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Card Info */}
                      {participant.card && (
                        <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-purple-600 mb-2">Invitation Card</p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                            <div>
                              <span className="text-xs text-slate-500">Event</span>
                              <p className="font-semibold text-slate-800">{participant.card.eventTitle}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Code</span>
                              <p className="font-semibold text-slate-800 font-mono">{participant.card.eventCode}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Generated</span>
                              <p className="font-semibold text-slate-800">{formatDateTime(participant.card.cardGeneratedAt)}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Downloaded</span>
                              <p className="font-semibold text-slate-800">{participant.card.downloadedAt ? formatDateTime(participant.card.downloadedAt) : "Not yet"}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditStart(participant)}
                          disabled={processingIds.has(id)}
                          className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 border-blue-200"
                        >
                          <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                          Edit
                        </Button>

                        {participant.payment?.status === "approved" && participant.payment._id && onRefreshCard && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onRefreshCard(participant.payment!._id!)}
                            disabled={processingIds.has(participant.payment._id)}
                            className="text-purple-600 hover:bg-purple-50 hover:text-purple-700 border-purple-200"
                          >
                            {processingIds.has(participant.payment._id) ? (
                              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                            )}
                            Update Card
                          </Button>
                        )}

                        {onSendMessage && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openMessageDialog(participant)}
                            className={`border-amber-200 ${
                              participant.payment?.status === "rejected"
                                ? "text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                                : "text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                            }`}
                          >
                            <Send className="h-3.5 w-3.5 mr-1.5" />
                            {participant.payment?.status === "rejected" ? "Send Rejection Note" : "Send Message"}
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteClick(id)}
                          disabled={processingIds.has(id)}
                          className="ml-auto text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          {processingIds.has(id) ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-slate-500">No participants found.</div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingId} onOpenChange={(open) => !open && setEditingId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Participant</DialogTitle>
            <DialogDescription>Update participant information</DialogDescription>
          </DialogHeader>

          {editingId && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Name</label>
                <Input
                  value={editForm.name || ""}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Full name"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Email</label>
                <Input
                  type="email"
                  value={editForm.email || ""}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="Email address"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Phone</label>
                <Input
                  value={editForm.phone || ""}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="Phone number"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Roll Number</label>
                <Input
                  value={editForm.rollNumber || ""}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, rollNumber: e.target.value }))}
                  placeholder="Roll number"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Semester</label>
                  <Select
                    value={editForm.semester}
                    onValueChange={(value) => setEditForm((prev) => ({ ...prev, semester: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select semester" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2nd</SelectItem>
                      <SelectItem value="4">4th</SelectItem>
                      <SelectItem value="6">6th</SelectItem>
                      <SelectItem value="8">8th</SelectItem>
                      <SelectItem value="ADP">ADP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Shift</label>
                  <Select
                    value={editForm.shift}
                    onValueChange={(value) => setEditForm((prev) => ({ ...prev, shift: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select shift" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning</SelectItem>
                      <SelectItem value="evening">Evening</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-4">
                <Button variant="outline" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleEditSave}
                  className="bg-[#173f31] hover:bg-[#0f2b21] text-white"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Send Message Dialog */}
      <Dialog open={!!messageDialogId} onOpenChange={(open) => !open && setMessageDialogId(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-amber-600" />
              Send Personalized Message
            </DialogTitle>
            <DialogDescription>
              Send an email to{" "}
              <span className="font-semibold text-slate-900">{messageParticipant?.name}</span>{" "}
              ({messageParticipant?.email})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {messageParticipant?.payment?.status === "rejected" && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-red-600 mb-1">Payment was rejected</p>
                <p className="text-sm text-red-800">
                  {messageParticipant.payment.adminNotes || "No reason provided"}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Subject</label>
              <Input
                value={messageSubject}
                onChange={(e) => setMessageSubject(e.target.value)}
                placeholder="Email subject..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Message</label>
              <Textarea
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Write your personalized message..."
                rows={8}
                className="resize-none"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setMessageDialogId(null)} disabled={sendingMessage}>
                Cancel
              </Button>
              <Button
                onClick={handleSendMessage}
                disabled={sendingMessage || !messageSubject.trim() || !messageBody.trim()}
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                {sendingMessage ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Email
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
