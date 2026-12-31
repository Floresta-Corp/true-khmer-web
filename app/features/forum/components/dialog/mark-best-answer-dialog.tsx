import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { useFeatures } from "~/hooks/use-features";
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
    /** Used instead of `description` while points are switched off. */
    descriptionWithoutPoints?: string;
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
    descriptionWithoutPoints:
      "This answer will replace your current best answer.",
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
    descriptionWithoutPoints:
      "This answer will no longer be highlighted as the best solution.",
    confirm: "Unmark",
    pending: "Unmarking...",
    success: "Best answer unmarked.",
    failure: "Failed to unmark the best answer.",
  },
};

/**
 * Every best-answer dialog shares this fetcher, so the page can watch it. The
 * dialog itself usually unmounts as the request settles: the revalidated
 * answers move it out of (or into) the best-answer section.
 */
const BEST_ANSWER_FETCHER_KEY = "forum-best-answer";

function isDialogMode(value: unknown): value is BestAnswerDialogMode {
  return typeof value === "string" && value in COPY;
}

/**
 * Toasts the outcome of a best-answer submission. Call it from the question
 * page, which stays mounted when the dialog that submitted is gone.
 */
export function useBestAnswerToast() {
  const fetcher = useFetcher({ key: BEST_ANSWER_FETCHER_KEY });
  const submittedMode = useRef<BestAnswerDialogMode | null>(null);

  useEffect(() => {
    if (fetcher.state === "submitting") {
      const mode = fetcher.formData?.get("mode");
      submittedMode.current = isDialogMode(mode) ? mode : "mark";
      return;
    }

    if (submittedMode.current && fetcher.state === "idle" && fetcher.data) {
      const copy = COPY[submittedMode.current];
      submittedMode.current = null;
      const { ok, message } = readActionResult(fetcher.data);

      if (ok) {
        toast.success(copy.success);
      } else {
        toast.error(message ?? copy.failure);
      }
    }
  }, [fetcher.state, fetcher.data, fetcher.formData]);
}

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
  const { points: pointsVisible } = useFeatures();
  const description = pointsVisible
    ? copy.description
    : (copy.descriptionWithoutPoints ?? copy.description);
  const fetcher = useFetcher({ key: BEST_ANSWER_FETCHER_KEY });
  const isSubmitting = fetcher.state !== "idle";
  const wasSubmitting = useRef(false);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;

  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  // Toasts come from useBestAnswerToast; this only closes on success, for
  // when the dialog is still mounted. A failure leaves it open to retry.
  useEffect(() => {
    if (fetcher.state === "submitting") {
      wasSubmitting.current = true;
    }

    if (wasSubmitting.current && fetcher.state === "idle" && fetcher.data) {
      wasSubmitting.current = false;
      if (readActionResult(fetcher.data).ok) setOpen(false);
    }
  }, [fetcher.state, fetcher.data]);

  const handleConfirm = () => {
    fetcher.submit(
      { actionType: copy.actionType, answerId, mode },
      { method: "post" },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}

      <DialogContent className="max-w-sm">
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>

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
