import { useEffect, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { SuggestedTaskAction } from "@/lib/ai-context";
import type { Campaign, TaskPriority } from "@/data/types";

interface ConfirmTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: SuggestedTaskAction | null;
  campaigns: Campaign[];
  onConfirm: (task: {
    title: string;
    campaignId: string;
    owner: string;
    dueDate: string;
    priority: TaskPriority;
    notes: string;
  }) => void;
}

export function ConfirmTaskDialog({
  open,
  onOpenChange,
  draft,
  campaigns,
  onConfirm,
}: ConfirmTaskDialogProps) {
  const [title, setTitle] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [owner, setOwner] = useState("");
  const [dueDate, setDueDate] = useState("2025-12-06");
  const [priority, setPriority] = useState<TaskPriority>("high");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!draft) return;
    setTitle(draft.title);
    setCampaignId(
      campaigns.some((c) => c.id === draft.campaignId)
        ? draft.campaignId
        : (campaigns[0]?.id ?? ""),
    );
    setOwner(draft.owner || "Growth Team");
    setDueDate(draft.dueDate || "2025-12-06");
    setPriority(draft.priority || "medium");
    setNotes(draft.rationale ? `AI Rationale: ${draft.rationale}` : "");
  }, [draft, campaigns]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !campaignId) return;
    onConfirm({
      title: title.trim(),
      campaignId,
      owner: owner.trim() || "Growth Team",
      dueDate: dueDate || "2025-12-06",
      priority,
      notes: notes.trim(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Confirm campaign task
          </DialogTitle>
          <DialogDescription>
            Review and confirm before adding this recommended action to your persisted campaign
            tasks.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="confirm-task-title">Task title</Label>
            <Input
              id="confirm-task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="confirm-task-campaign">Campaign</Label>
              <Select value={campaignId} onValueChange={setCampaignId}>
                <SelectTrigger id="confirm-task-campaign">
                  <SelectValue placeholder="Select campaign" />
                </SelectTrigger>
                <SelectContent>
                  {campaigns.map((campaign) => (
                    <SelectItem key={campaign.id} value={campaign.id}>
                      {campaign.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-task-priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as TaskPriority)}
              >
                <SelectTrigger id="confirm-task-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="confirm-task-owner">Owner</Label>
              <Input
                id="confirm-task-owner"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-task-due">Deadline</Label>
              <Input
                id="confirm-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-task-notes">Evidence / rationale</Label>
            <Textarea
              id="confirm-task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <CheckCircle2 className="size-4" />
              Confirm & create task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
