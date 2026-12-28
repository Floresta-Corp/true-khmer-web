import type { RefObject } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "~/components/ui/dialog";
import { Spinner } from "~/components/ui/spinner";

export type ConfirmablePostingAction = "close" | "mark_complete";

const COPY: Record<
  ConfirmablePostingAction,
  { title: string; description: string }
> = {
  close: {
    title: "Close Recruitment",
    description:
      "This will close recruitment and stop receiving new applications.",
  },
  mark_complete: {
    title: "Mark as Completed",
    description:
      "Mark this posting as completed. Once completed, this posting can no longer be cancelled.",
  },
};

type Props = {
  action: ConfirmablePostingAction | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  /** Where focus goes on close; the menu item that opened us is gone by then. */
  returnFocusRef?: RefObject<HTMLElement | null>;
};

export default function PostingActionConfirmDialog({
  action,
  isSubmitting,
  onOpenChange,
  onConfirm,
  returnFocusRef,
}: Props) {
  const copy = action ? COPY[action] : null;

  return (
    <Dialog open={action !== null} onOpenChange={onOpenChange}>
      <DialogContent
        onClick={(e) => e.stopPropagation()}
        onCloseAutoFocus={(e) => {
          const trigger = returnFocusRef?.current;
          if (!trigger?.isConnected) return;
          e.preventDefault();
          trigger.focus();
        }}
        className="max-w-md rounded-2xl px-6 py-8"
      >
        <DialogTitle className="text-xl font-bold">{copy?.title}</DialogTitle>
        <DialogDescription>{copy?.description}</DialogDescription>
        <DialogFooter className="mt-2 border-0 bg-transparent p-0">
          <Button
            variant="outline"
            className="cursor-pointer"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="cursor-pointer bg-blue-500 text-white hover:bg-blue-600"
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            {isSubmitting ? <Spinner /> : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
