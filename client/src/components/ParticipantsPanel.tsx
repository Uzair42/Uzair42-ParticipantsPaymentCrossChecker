import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Trash2, Edit2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

interface Participant {
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  rollNumber: string;
  semester: string;
  shift: string;
  isBlocked?: boolean;
  [key: string]: any;
}

interface ParticipantsPanelProps {
  participants: Participant[];
  isLoading: boolean;
  onDelete: (participantId: string) => Promise<void>;
  onEdit: (participantId: string, updates: any) => Promise<void>;
  processingIds: Set<string>;
}

export function ParticipantsPanel({
  participants,
  isLoading,
  onDelete,
  onEdit,
  processingIds,
}: ParticipantsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Participant>>({});
  const [searchTerm, setSearchTerm] = useState("");

  const filteredParticipants = participants.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
      if (editForm.name && editForm.name !== participants.find(p => p._id === editingId)?.name) {
        updates.name = editForm.name;
      }
      if (editForm.email && editForm.email !== participants.find(p => p._id === editingId)?.email) {
        updates.email = editForm.email;
      }
      if (editForm.phone !== undefined && editForm.phone !== participants.find(p => p._id === editingId)?.phone) {
        updates.phone = editForm.phone;
      }
      if (editForm.rollNumber && editForm.rollNumber !== participants.find(p => p._id === editingId)?.rollNumber) {
        updates.rollNumber = editForm.rollNumber;
      }
      if (editForm.semester && editForm.semester !== participants.find(p => p._id === editingId)?.semester) {
        updates.semester = editForm.semester;
      }
      if (editForm.shift && editForm.shift !== participants.find(p => p._id === editingId)?.shift) {
        updates.shift = editForm.shift;
      }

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
        toast.success("Participant deleted successfully");
      } catch (error: any) {
        toast.error(error?.message || "Failed to delete participant");
      }
    }
  };

  return (
    <div className="space-y-4">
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
        <div className="space-y-3 max-h-[60vh] overflow-y-auto">
          {filteredParticipants.map((participant) => {
            const id = participant._id || "";
            return (
              <div key={id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 hover:bg-slate-100">
                <div className="flex-1">
                  <p className="font-semibold text-slate-900">{participant.name}</p>
                  <p className="text-sm text-slate-600">{participant.email}</p>
                  <div className="mt-2 flex gap-2 flex-wrap">
                    <Badge className="bg-slate-200 text-slate-800">{participant.rollNumber}</Badge>
                    <Badge className="bg-slate-200 text-slate-800">{participant.semester}th Sem</Badge>
                    <Badge className="bg-slate-200 text-slate-800 capitalize">{participant.shift}</Badge>
                    {participant.isBlocked && <Badge className="bg-red-100 text-red-800">🚫 Blocked</Badge>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleEditStart(participant)}
                    disabled={processingIds.has(id)}
                    className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteClick(id)}
                    disabled={processingIds.has(id)}
                    className="ml-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    {processingIds.has(id) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-slate-500">
          No participants found.
        </div>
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
                  <Select value={editForm.semester} onValueChange={(value) => setEditForm((prev) => ({ ...prev, semester: value }))}>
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
                  <Select value={editForm.shift} onValueChange={(value) => setEditForm((prev) => ({ ...prev, shift: value }))}>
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
                <Button
                  variant="outline"
                  onClick={() => setEditingId(null)}
                >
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
    </div>
  );
}
