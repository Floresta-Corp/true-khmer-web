import { Star, Trash2, Send, Info } from "lucide-react";
import type {
  OpportunityDetail,
  Role,
} from "~/features/volunteer/types/opportunities";
import VolunteerApplicationDialog from "../dialog/volunteer-application-dialog";
import { formatDate } from "date-fns";
import { useVolunteerSelectedRoles } from "../../../../stores/selected-volunteer-roles-store";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { useLocation, useNavigate } from "react-router";
import { useEffect } from "react";

interface ApplicationSummaryProps {
  volunteer: OpportunityDetail;
  disableApplyButton?: boolean;
  disableButtonMessage?: string;
  totalCapacity: number;
  onApplyNoRoles?: () => void;
  isActiveTabOpenRoles?: boolean;
  userId?: string | null;
  onRoleFull?: () => void;
}

export default function ApplicationSummary({
  volunteer,
  totalCapacity,
  disableApplyButton,
  disableButtonMessage,
  onApplyNoRoles,
  isActiveTabOpenRoles,
  userId,
  onRoleFull,
}: ApplicationSummaryProps) {
  const { selectedRoleIds, topPickRoleId, removeRole, setTopPick } =
    useVolunteerSelectedRoles();
  const fullSelected = volunteer.roles.filter(
    (r) => r.remaining <= 0 && selectedRoleIds.includes(r.id),
  );
  useEffect(() => {
    if (
      topPickRoleId &&
      volunteer.roles.some((r) => r.id === topPickRoleId && r.remaining <= 0)
    )
      setTopPick(topPickRoleId);
  }, [topPickRoleId, volunteer.roles, setTopPick]);

  const selectedRoles = volunteer.roles.filter((r) =>
    selectedRoleIds.includes(r.id),
  );

  const hasAnyApplied = selectedRoleIds.some((id) => {
    const role = volunteer.roles.find((r) => r.id === id);
    return role?.viewerApplied;
  });

  return (
    <aside className="h-fit rounded-[14px] border border-[#e1e7ef] bg-white p-8">
      <h2 className="text-lg font-semibold tracking-[-0.44px] text-[#030213]">
        Application Summary
      </h2>

      <SummaryDetails
        volunteer={volunteer}
        totalCapacity={totalCapacity}
        selectedRoles={selectedRoles}
        topPickRoleId={topPickRoleId}
        removeRole={removeRole}
        setTopPick={setTopPick}
        fullSelected={fullSelected}
        onRemoveFull={() => fullSelected.forEach((r) => removeRole(r.id))}
      />
      <ActionButtons
        roles={volunteer.roles}
        selectedRoleIds={selectedRoleIds}
        topPickRoleId={topPickRoleId}
        onRoleFull={onRoleFull}
        disableApplyButton={disableApplyButton || hasAnyApplied}
        disableButtonMessage={disableButtonMessage}
        onApplyNoRoles={onApplyNoRoles}
        isActiveTabOpenRoles={isActiveTabOpenRoles}
        opportunityTitle={volunteer.title}
        userId={userId}
      />
    </aside>
  );
}

interface SummaryDetailsProps {
  volunteer: OpportunityDetail;
  totalCapacity: number;
  selectedRoles: Role[];
  topPickRoleId: string | null;
  removeRole: (roleId: string) => void;
  setTopPick: (roleId: string) => void;
  fullSelected: Role[];
  onRemoveFull: () => void;
}

function SummaryDetails({
  volunteer,
  totalCapacity,
  selectedRoles,
  topPickRoleId,
  removeRole,
  setTopPick,
  fullSelected,
  onRemoveFull,
}: SummaryDetailsProps) {
  return (
    <div className="mt-6">
      <div className="space-y-3 border-b border-[#f1f5f9] pb-5 text-[14px]">
        <div className="flex items-center justify-between">
          <span className="text-[#64748b]">Open Roles</span>
          <span className="flex items-center justify-center rounded-md bg-[#eff6ff] px-2.5 py-1 text-[13px] font-bold text-[#2f6fe4]">
            {totalCapacity === 0
              ? "Full"
              : `${totalCapacity} Spot${totalCapacity === 1 ? "" : "s"}`}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#64748b]">Deadline</span>
          <span className="font-bold text-[#0f172a]">
            {formatDate(volunteer?.applicationDeadline, "MMM dd, yyyy")}
          </span>
        </div>
      </div>

      <div className="pt-5">
        <div className="mb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#0f172a]">
              Selected Roles
            </h3>
            <span className="flex h-5.5 min-w-5.5 items-center justify-center rounded bg-[#f1f5f9] px-1.5 text-[12px] font-semibold text-[#475569]">
              {selectedRoles.length}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Mark your most preferred role with a star
          </p>
        </div>

        {selectedRoles.length === 0 ? (
          <div className="flex h-22 items-center justify-center rounded-[14px] border border-dashed border-[#e2e8f0] bg-[#fafafa]">
            <span className="text-[13px] text-[#94a3b8]">
              No roles selected yet
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            {fullSelected.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-lg">
                <span>Full roles will be skipped when you apply.</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRemoveFull}
                >
                  Remove full roles
                </Button>
              </div>
            )}
            <AnimatePresence mode="popLayout">
              {selectedRoles.map((role) => (
                <motion.div
                  key={role.id}
                  layout
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -20, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "flex items-center justify-between rounded-[18px] border px-5 py-4",
                    role.remaining <= 0
                      ? "border-gray-200 bg-gray-100 opacity-60"
                      : topPickRoleId === role.id
                        ? "border-[#fef08a] bg-[#fffdf5]"
                        : "border-[#f1f5f9] bg-[#fcfcfd]",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className={cn(
                        "truncate text-[15px] font-bold",
                        topPickRoleId === role.id
                          ? "text-[#c2410c]"
                          : "text-[#0f172a]",
                      )}
                    >
                      {role.title}
                    </span>
                    {role.remaining <= 0 && (
                      <span className="rounded bg-gray-200 px-2 py-0.5 text-xs">
                        Full
                      </span>
                    )}
                  </div>
                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={role.remaining <= 0}
                      onClick={() => setTopPick(role.id)}
                      className={cn(
                        "group flex size-8 items-center justify-center rounded-full transition-colors",
                        topPickRoleId === role.id
                          ? "bg-white text-[#f59e0b] hover:bg-[#f59f0b30]"
                          : "hover:bg-gray-100 hover:text-[#f59e0b]",
                      )}
                      title="Mark as Top Pick"
                    >
                      <Star
                        className={cn(
                          "size-4 transition-colors",
                          topPickRoleId === role.id ? "fill-[#f59e0b]" : "",
                        )}
                      />
                    </button>
                    <Button
                      variant={"ghost"}
                      onClick={() => removeRole(role.id)}
                      className="flex size-8 items-center justify-center overflow-hidden rounded-full transition-colors hover:bg-red-50 hover:text-red-500"
                      title="Remove"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

interface ActionButtonsProps {
  roles: Role[];
  selectedRoleIds: string[];
  topPickRoleId: string | null;
  disableApplyButton?: boolean;
  onApplyNoRoles?: () => void;
  isActiveTabOpenRoles?: boolean;
  disableButtonMessage?: string;
  opportunityTitle: string;
  userId?: string | null;
  onRoleFull?: () => void;
}

function ActionButtons({
  roles,
  selectedRoleIds,
  topPickRoleId,
  disableApplyButton,
  onApplyNoRoles,
  isActiveTabOpenRoles,
  opportunityTitle,
  disableButtonMessage,
  userId,
  onRoleFull,
}: ActionButtonsProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const availableRoleIds = selectedRoleIds.filter((id) =>
    roles.some((role) => role.id === id && role.remaining > 0),
  );
  const isNoRolesSelected = selectedRoleIds.length === 0;
  const isNoRolesAvailable = availableRoleIds.length === 0;

  return (
    <div className="mt-6 space-y-3.5">
      <AnimatePresence mode="wait" initial={false}>
        {/* Uses the full selection, not just available roles: swapping branches
            when a role fills would unmount an open application dialog. */}
        {isNoRolesSelected && !isActiveTabOpenRoles ? (
          <motion.div
            key="button-switch"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Button
              // disabled={disableApplyButton}
              onClick={onApplyNoRoles}
              className="h-10 w-full gap-2 bg-[#2f6fe4] text-sm font-medium text-[#f8fafc] hover:bg-[#245fca]"
            >
              Show Available Roles
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="dialog-button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {userId ? (
              <VolunteerApplicationDialog
                roles={roles}
                selectedRoleIds={selectedRoleIds}
                topPickRoleId={topPickRoleId}
                opportunityTitle={opportunityTitle}
                onRoleFull={onRoleFull}
                trigger={
                  <Button
                    disabled={disableApplyButton || isNoRolesAvailable}
                    className="h-10 w-full gap-2 bg-[#2f6fe4] text-sm font-medium text-[#f8fafc] hover:bg-[#245fca]"
                  >
                    <Send className="size-4" />
                    Apply Now
                  </Button>
                }
              />
            ) : (
              <Button
                disabled={isNoRolesAvailable}
                onClick={() => {
                  const redirectTo = `${location.pathname}${location.search}`;
                  navigate(
                    `/login?redirectTo=${encodeURIComponent(redirectTo)}`,
                  );
                }}
                className="h-10 w-full gap-2 bg-[#2f6fe4] text-sm font-medium text-[#f8fafc] hover:bg-[#245fca]"
              >
                <Send className="size-4" />
                Apply Now
              </Button>
            )}
          </motion.div>
        )}
        {disableApplyButton && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3 rounded-lg bg-amber-100 px-3 py-1.5 text-gray-500"
          >
            <Info className="size-6" />
            <p className="text-xs">{disableButtonMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
