import { Users, CheckCircle2, Star } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "~/components/ui/accordion";
import type { Role } from "~/features/volunteer/types/opportunities";
import { useVolunteerSelectedRoles } from "../../../../stores/selected-volunteer-roles-store";
import { cn } from "~/lib/utils";
import { AnimatePresence, motion } from "motion/react";

interface AvailableRolesSectionProps {
  roles: Role[];
  showHeader?: boolean;
  hideApplyButton?: boolean;
  isClosed: boolean;
}

export default function AvailableRolesSection({
  roles,
  hideApplyButton,
  showHeader = true,
  isClosed,
}: AvailableRolesSectionProps) {
  return (
    <div className="space-y-5">
      {showHeader && (
        <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-[-0.44px] text-[#030213]">
          <Users className="size-[17.5px] text-[#2563eb]" />
          Available Roles (
          {roles.reduce((a, b) => a + Math.max(0, b.remaining), 0)})
        </h2>
      )}

      <Accordion
        type="multiple"
        className="space-y-5"
        defaultValue={[roles[0].id]}
      >
        {roles.map((role) => (
          <RoleCard
            isClosed={isClosed}
            key={role.id}
            role={role}
            roles={roles}
            hideApplyButton={hideApplyButton}
          />
        ))}
      </Accordion>
    </div>
  );
}

interface RoleCardProps {
  role: Role;
  roles: Role[];
  hideApplyButton?: boolean;
  isClosed: boolean;
}

function RoleCard({ role, hideApplyButton, isClosed }: RoleCardProps) {
  const {
    addRole,
    removeRole,
    setTopPick,
    isRoleSelected,
    isTopPick,
    selectedRoleIds,
  } = useVolunteerSelectedRoles();

  const selected = isRoleSelected(role.id);
  const topPick = isTopPick(role.id);
  const isFull = role.remaining <= 0;

  const handleSelectRole = () => {
    addRole(role.id);
  };

  return (
    <AccordionItem
      value={role.id}
      className="overflow-hidden rounded-[16px] border border-gray-200"
    >
      <AccordionTrigger className="items-center rounded-none px-5.25 py-4 text-left no-underline hover:no-underline [&>svg]:size-[17.5px] [&>svg]:text-[#2f6fe4]">
        <div className="flex w-full items-center justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[#0a0a0a]">
              {role.title}
            </h3>
            <p className="mt-1 flex items-center gap-2 text-[14px] font-medium text-[#99A1AF]">
              <span
                className={cn(
                  "text-[14px] font-medium",
                  isFull
                    ? "rounded bg-gray-100 px-2 py-0.5 text-gray-600"
                    : "text-[#009966]",
                )}
              >
                {isFull
                  ? "Full"
                  : `${role.remaining} spost${role.remaining === 1 ? "" : "s"} open`}
              </span>
            </p>
          </div>
        </div>
      </AccordionTrigger>

      <AccordionContent className="rounded-b-[16px] border-t border-[#0000001A] px-5.25 pt-7.25">
        <div className="grid gap-5 lg:grid-cols-2">
          <ResponsibilitiesSection items={role.responsibilities} />
          <RequirementsSection items={role.requirements} />
        </div>

        {!hideApplyButton ? (
          <div className="my-7.25 w-full pt-7.25 pb-3">
            <div className="flex w-full items-center gap-2">
              <Button
                disabled={role.viewerApplied || isClosed || isFull}
                title={isFull ? "This role is full" : undefined}
                className={cn(
                  "h-10 flex-1 bg-[#1c5dd4] px-6 text-sm font-medium text-[#f8fafc] hover:bg-[#184fb0]",
                  (role.viewerApplied || isFull) && "opacity-50",
                  !selected && "w-full",
                )}
                onClick={handleSelectRole}
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={selected ? "selected" : "select"}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                  >
                    {role.viewerApplied
                      ? "Applied"
                      : isFull
                        ? "Role full"
                        : selected
                          ? "Selected"
                          : "Select Role"}
                  </motion.span>
                </AnimatePresence>
              </Button>
              <AnimatePresence>
                {selected && !isFull && (
                  <motion.div
                    key="top-pick-btn"
                    initial={{ opacity: 0, x: -16, width: 0 }}
                    animate={{ opacity: 1, x: 0, width: "auto" }}
                    exit={{ opacity: 0, x: 16, width: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <Button
                      type="button"
                      variant={topPick ? "default" : "outline"}
                      className={cn(
                        "h-10 px-3 text-sm",
                        topPick
                          ? "bg-[#2f6fe4] text-white hover:bg-[#245fca]"
                          : "border-[#e1e7ef] text-[#65758b] hover:bg-[#f8fafc]",
                      )}
                      onClick={() => setTopPick(role.id)}
                    >
                      <Star className={cn("size-4", topPick && "fill-white")} />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {selected && (
                  <motion.div
                    key="remove-btn"
                    initial={{ opacity: 0, x: -16, width: 0 }}
                    animate={{ opacity: 1, x: 0, width: "auto" }}
                    exit={{ opacity: 0, x: 16, width: 0 }}
                    transition={{
                      duration: 0.2,
                      ease: "easeInOut",
                      delay: 0.05,
                    }}
                    className="overflow-hidden"
                  >
                    <Button
                      type="button"
                      variant="destructive"
                      className="h-10 px-3 text-sm"
                      onClick={() => removeRole(role.id)}
                    >
                      Remove
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {role.viewerApplied && (
                <motion.div
                  key="applied-notice"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.18 }}
                  className="mt-3 rounded-lg bg-emerald-500 px-3 py-2 font-semibold text-white"
                >
                  <p className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className="size-4" />
                    You have already applied for this role
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="mb-3" />
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

interface ResponsibilitiesSectionProps {
  items: string[];
}

function ResponsibilitiesSection({ items }: ResponsibilitiesSectionProps) {
  return (
    <div className="space-y-2.5">
      <h4 className="text-[16px] font-semibold text-[#030213] uppercase">
        Responsibilities
      </h4>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item}
            className="flex gap-3 text-sm text-gray-600 dark:text-slate-300"
          >
            <CheckCircle2 className="mt-0.5 size-[17.5px] shrink-0 text-[#009966]" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface RequirementsSectionProps {
  items: string[];
}

function RequirementsSection({ items }: RequirementsSectionProps) {
  return (
    <div className="space-y-3.5">
      <h4 className="text-[16px] font-semibold text-[#030213] uppercase">
        Requirements
      </h4>
      <ul className="space-y-3.5">
        {items.map((item) => (
          <li
            key={item}
            className="flex gap-3 text-sm text-gray-600 dark:text-slate-300"
          >
            <CheckCircle2 className="mt-0.5 size-[17.5px] shrink-0 text-[#009966]" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
