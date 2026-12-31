import { useState, type ReactNode } from "react";
import {
  Archive,
  ArchiveRestore,
  CircleX,
  ExternalLink,
  MoreVertical,
} from "lucide-react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import type { Application } from "~/features/myspace/types";
import ApplicationStatusConfirmDialog from "./application-status-confirm-dialog";
import { useMyApplicationStatusAction } from "~/features/myspace/hooks/use-my-application-status-action";

interface MyApplicationActionsProps {
  application: Application;
  detailsHref?: string;
  listingHref?: string;
  trigger?: ReactNode;
  canArchive?: boolean;
  isArchived?: boolean;
  isArchiving?: boolean;
  onArchive?: () => void;
}

interface ActionMenuItemProps {
  icon: ReactNode;
  text: string;
  onClick?: () => void;
  disabled?: boolean;
  children?: ReactNode;
}

function ActionMenuItem({
  icon,
  text,
  onClick,
  disabled,
  children,
}: ActionMenuItemProps) {
  return (
    <DropdownMenuItem
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-bold text-slate-600 focus:bg-[#F8F9FA] dark:text-slate-300 dark:focus:bg-slate-800 data-disabled:cursor-not-allowed data-disabled:opacity-45"
    >
      {icon}
      {children ?? text}
    </DropdownMenuItem>
  );
}

export function MyApplicationActions({
  application,
  detailsHref,
  listingHref,
  trigger,
  canArchive,
  isArchived,
  isArchiving,
  onArchive,
}: MyApplicationActionsProps) {
  const { isSubmitting, submitStatusAction } = useMyApplicationStatusAction();
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const archived = isArchived ?? Boolean(application.archivedAt);
  const isArchiveEnabled =
    Boolean(onArchive) && (archived || (canArchive ?? application.canArchive));
  const pendingRoles = application.roles.filter((role) =>
    ["SUBMITTED", "UNDER_REVIEW"].includes(role.status.toUpperCase()),
  );
  // Per role, not per group: the group reads APPROVED as soon as one role is,
  // while the API still lets the roles under review be withdrawn.
  const canWithdraw = pendingRoles.length > 0;
  const keepsOffer = application.roles.some(
    (role) => role.status.toUpperCase() === "APPROVED",
  );

  function handleWithdraw() {
    const pendingRole = pendingRoles[0];
    if (!canWithdraw || !pendingRole || isSubmitting) return;

    submitStatusAction(
      application.sourceType === "PROJECT" ? "projects" : "volunteer",
      pendingRole.applicationId,
      "withdraw",
      () => setWithdrawDialogOpen(false),
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger ?? (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-lg hover:bg-gray-100"
              aria-label="More options"
            >
              <MoreVertical className="size-4" />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56 rounded-2xl p-2">
          {detailsHref ? (
            <DropdownMenuItem asChild>
              <Link
                to={detailsHref}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-bold text-slate-600 focus:bg-[#F8F9FA] dark:text-slate-300 dark:focus:bg-slate-800"
              >
                <ExternalLink className="size-4" />
                View Details
              </Link>
            </DropdownMenuItem>
          ) : null}
          {listingHref ? (
            <DropdownMenuItem asChild>
              <Link
                to={listingHref}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-bold text-slate-600 focus:bg-[#F8F9FA] dark:text-slate-300 dark:focus:bg-slate-800"
              >
                <ExternalLink className="size-4" />
                View Listing Post
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            disabled={!canWithdraw}
            onSelect={() => setWithdrawDialogOpen(true)}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-bold text-red-600 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:focus:bg-red-950/30 dark:focus:text-red-300 data-disabled:cursor-not-allowed data-disabled:opacity-45"
          >
            <CircleX className="size-4" />
            Withdraw
          </DropdownMenuItem>
          <ActionMenuItem
            icon={
              archived ? (
                <ArchiveRestore className="size-4" />
              ) : (
                <Archive className="size-4" />
              )
            }
            text={
              archived
                ? isArchiving
                  ? "Unarchiving..."
                  : "Unarchive"
                : isArchiveEnabled
                  ? isArchiving
                    ? "Archiving..."
                    : "Archive"
                  : "Archive"
            }
            disabled={!isArchiveEnabled || isArchiving}
            onClick={onArchive}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <ApplicationStatusConfirmDialog
        action="withdraw"
        pendingRoleCount={pendingRoles.length || 1}
        keepsOffer={keepsOffer}
        isSubmitting={isSubmitting}
        open={withdrawDialogOpen}
        onOpenChange={setWithdrawDialogOpen}
        onConfirm={handleWithdraw}
      />
    </>
  );
}
