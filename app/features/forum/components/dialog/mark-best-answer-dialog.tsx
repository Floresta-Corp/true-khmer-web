import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { readActionResult } from "~/lib/action-result";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";

/**
 * mark: no best answer yet. change: another answer is the best one, and this
 * one replaces it. unmark: this is the best answer, and it stops being one.
 */
export type BestAnswerDialogMode = "mark" | "change" | "unmark";

const COPY: Record<
  BestAnswerDialogMode,
  {
    actionType: string;
    title: string;
    description: string;
    confirm: string;
    pending: string;
    success: string;
    failure: string;
  }
> = {
  mark: {
    actionType: "mark-as-best-answer",
    title: "Mark as best answer?",
    description:
      "This answer will be highlighted as the best solution to your question. You can change or unmark it later.",
    confirm: "Confirm",
    pending: "Marking...",
    success: "Marked as best answer!",
    failure: "Failed to mark as best answer.",
  },
  change: {
    actionType: "mark-as-best-answer",
    title: "Change best answer?",
    description:
      "This answer will replace your current best answer, and the best-answer points move to its author.",
    confirm: "Change",
    pending: "Changing...",
    success: "Best answer changed.",
    failure: "Failed to change the best answer.",
  },
  unmark: {
    actionType: "unmark-best-answer",
    title: "Unmark best answer?",
    description:
      "This answer will no longer be highlighted as the best solution, and its author loses the best-answer points.",
    confirm: "Unmark",
    pending: "Unmarking...",
    success: "Best answer unmarked.",
    failure: "Failed to unmark the best answer.",
  },
};

interface MarkBestAnswerDialogProps {
  answerId: string;
  mode?: BestAnswerDialogMode;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function MarkBestAnswerDialog({
  answerId,
  mode = "mark",
  trigger,
  open: controlledOpen,
  onOpenChange,
}: MarkBestAnswerDialogProps) {
  const copy = COPY[mode];
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";
  const wasSubmitting = useRef(false);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;

  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (fetcher.state === "submitting") {
      wasSubmitting.current = true;
    }

    if (wasSubmitting.current && fetcher.state === "idle" && fetcher.data) {
      wasSubmitting.current = false;
      const { ok, message } = readActionResult(fetcher.data);

      if (ok) {
        setOpen(false);
        toast.success(copy.success);
      } else {
        toast.error(message ?? copy.failure);
      }
    }
  }, [fetcher.state, fetcher.data]);

  const handleConfirm = () => {
    fetcher.submit(
      { actionType: copy.actionType, answerId },
      { method: "post" },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}

      <DialogContent className="max-w-sm">
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancel
            </Button>
          </DialogClose>

          <Button
            type="button"
            variant="default"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="bg-blue-600"
          >
            {isSubmitting ? copy.pending : copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
