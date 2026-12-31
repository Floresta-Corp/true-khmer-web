import { useRef, useState } from "react";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import CommentFormDialog from "~/components/comment-form-dialog";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import type { RepliedBlogCommentResponse } from "~/types/api-client";
import { BLOG_COMMENT_ACTIONS } from "../../types";
import DeleteBlogCommentDialog from "./delete-blog-comment-dialog";

interface BlogCommentOwnerActionsProps {
  comment: RepliedBlogCommentResponse;
  label: string;
}

export default function BlogCommentOwnerActions({
  comment,
  label,
}: BlogCommentOwnerActionsProps) {
  const actionsButtonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingDialog, setPendingDialog] = useState<"edit" | "delete" | null>(
    null,
  );
  const [activeDialog, setActiveDialog] = useState<"edit" | "delete" | null>(
    null,
  );

  // The dialogs have no trigger of their own, so Radix would drop focus to the
  // page body. After a delete the button is gone; use the comments section.
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    const target =
      actionsButtonRef.current ?? document.getElementById("comments");
    target?.focus({ preventScroll: true });
  };

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={actionsButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-xl text-[#99a1af] hover:bg-[#f1f5f9] hover:text-[#344256]"
            aria-label={`${label} actions`}
          >
            <EllipsisVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="min-w-36 rounded-xl p-1.5"
          onCloseAutoFocus={(event) => {
            if (!pendingDialog) return;
            event.preventDefault();
            setActiveDialog(pendingDialog);
            setPendingDialog(null);
          }}
        >
          <DropdownMenuItem
            onSelect={() => setPendingDialog("edit")}
            className="gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#2c2f31]"
          >
            <Pencil className="size-4" />
            Edit {label}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setPendingDialog("delete")}
            className="gap-2.5 rounded-lg px-2.5 py-2 font-medium text-red-600 focus:bg-red-50 focus:text-red-700"
          >
            <Trash2 className="size-4" />
            Delete {label}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CommentFormDialog
        entityLabel={label}
        isEditing
        method="post"
        defaultValue={comment.body}
        formKey={`edit-comment-${comment.id}`}
        fields={{
          actionType: BLOG_COMMENT_ACTIONS.update,
          commentId: comment.id,
        }}
        open={activeDialog === "edit"}
        onOpenChange={(open) => setActiveDialog(open ? "edit" : null)}
        onCloseAutoFocus={restoreFocus}
      />
      <DeleteBlogCommentDialog
        commentId={comment.id}
        label={label}
        open={activeDialog === "delete"}
        onOpenChange={(open) => setActiveDialog(open ? "delete" : null)}
        onCloseAutoFocus={restoreFocus}
      />
    </>
  );
}
