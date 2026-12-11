import {
  BookmarkCheck,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  FileUser,
  GraduationCap,
  HandHeart,
  MessagesSquare,
  PenLine,
  Ticket,
  UserRound,
} from "lucide-react";
import { useRouteLoaderData } from "react-router";
import { Link, useLocation } from "~/lib/i18n/navigation";
import SpaceSwitchButton, {
  type SpaceSwitchFooter,
} from "~/components/space-switch/space-switch-button";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "~/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { useUserDisplay } from "~/hooks/use-user-display";
import { useIsPathEnabled } from "~/hooks/use-features";
import { cn } from "~/lib/utils";
import type { loader as appLayoutLoader } from "~/layout/app-layout";

export type SidebarNavItem = {
  id: string;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;

  matchPaths?: string[];
};

export interface AppSidebarProps {
  roleLabel: string;
  roleDescription?: string;

  items: SidebarNavItem[];
  headerAccentSrc?: string;

  footer: SpaceSwitchFooter;
}

const roleBadgeClassName =
  "w-fit truncate rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:outline-none";

export default function AppSidebar({
  roleLabel,
  roleDescription,
  items: allItems,
  headerAccentSrc,
  footer,
}: AppSidebarProps) {
  const location = useLocation();
  const { isMobile } = useSidebar();
  const routeData =
    useRouteLoaderData<typeof appLayoutLoader>("layout/app-layout");
  const user = routeData?.user;
  const { displayName, initials, profileImage } = useUserDisplay(user);
  const isPathEnabled = useIsPathEnabled();
  // Areas switched off in tk-admin drop out of the sidebar.
  const items = allItems.filter((item) => isPathEnabled(item.to));
  const switchFooter = useEnabledSpaceFooter(footer);

  if (isMobile) return null;

  const isUnder = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const activeId = items.reduce<string | null>((match, item) => {
    const matches = isUnder(item.to) || (item.matchPaths ?? []).some(isUnder);
    if (!matches) return match;

    const bestTo = items.find((candidate) => candidate.id === match)?.to ?? "";
    return item.to.length > bestTo.length ? item.id : match;
  }, null);

  return (
    <Sidebar
      collapsible="none"
      className="h-full border-r bg-white"
      style={{ width: "17.5rem" }}
    >
      <SidebarHeader className="p-4">
        <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-[#e2e8f0] p-4">
          {headerAccentSrc && (
            <img
              src={headerAccentSrc}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-2 -right-2 h-19 w-auto select-none"
            />
          )}
          <div
            className={cn(
              "relative flex min-w-0 items-center gap-3",
              headerAccentSrc && "pr-12",
            )}
          >
            <Avatar className="size-11 border border-[#f9fafb]">
              <AvatarImage
                src={profileImage || undefined}
                alt={displayName}
                className="object-cover"
              />
              <AvatarFallback className="bg-[#EFF6FF] text-sm font-semibold text-[#2F6FE4]">
                {initials}
              </AvatarFallback>
              <AvatarBadge className="bg-emerald-500 ring-2 ring-white" />
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-base font-semibold text-[#344256]">
                {displayName}
              </span>
              {roleDescription ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className={cn(roleBadgeClassName, "cursor-help")}
                    >
                      {roleLabel}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    align="start"
                    sideOffset={6}
                    className="leading-5"
                  >
                    {roleDescription}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <span className={roleBadgeClassName}>{roleLabel}</span>
              )}
            </div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarGroup>
          <SidebarMenu className="gap-2">
            {items.map((item) => (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  asChild
                  isActive={item.id === activeId}
                  className="rounded-xl px-3 py-5 text-[12px] font-normal transition-all data-[active=true]:bg-blue-50 data-[active=true]:text-blue-600"
                >
                  <Link to={item.to}>
                    <item.icon className="size-5 shrink-0" />
                    <span className="text-base">{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2">
        {switchFooter && <SpaceSwitchButton {...switchFooter} />}
      </SidebarFooter>
    </Sidebar>
  );
}

const workspaceNavItems: SidebarNavItem[] = [
  {
    id: "managevolunteer",
    label: "My Volunteer",
    to: "/workspace/volunteer",
    icon: HandHeart,
  },
  {
    id: "managelaunchpad",
    label: "My Launchpad",
    to: "/workspace/launchpad",
    icon: ClipboardList,
    matchPaths: ["/workspace/projects"],
  },
  {
    id: "discussion",
    label: "My Discussions",
    to: "/workspace",
    icon: MessagesSquare,
  },
  {
    id: "courselisting",
    label: "Course Listing",
    to: "/course-listing",
    icon: GraduationCap,
  },
  {
    id: "myevents",
    label: "My Events",
    to: "/my-events",
    icon: CalendarDays,
  },
  {
    id: "khmervoices",
    label: "My Voices",
    to: "/workspace/khmer-voices",
    icon: PenLine,
  },
];

export function useWorkspaceEntryPath(): string | null {
  const isPathEnabled = useIsPathEnabled();
  return workspaceNavItems.find((item) => isPathEnabled(item.to))?.to ?? null;
}

export function useEnabledSpaceFooter(
  footer: SpaceSwitchFooter | undefined,
): SpaceSwitchFooter | null {
  const workspaceEntry = useWorkspaceEntryPath();
  if (!footer) return null;
  if (footer.spaceId !== "workspace") return footer;
  return workspaceEntry ? { ...footer, to: workspaceEntry } : null;
}

export const mySpaceSidebarConfig: AppSidebarProps = {
  roleLabel: "Member",
  roleDescription:
    "You're in My Space, your personal area. Keep track of your profile, applications, tickets, saved items and classes.",
  items: [
    {
      id: "myprofile",
      label: "My Profile",
      to: "/myspace",
      icon: UserRound,
      matchPaths: ["/edit-profile", "/community-standing"],
    },
    {
      id: "myapplications",
      label: "My Applications",
      to: "/my-applications",
      icon: FileUser,
    },
    { id: "myticket", label: "My Tickets", to: "/my-ticket", icon: Ticket },
    {
      id: "saveditems",
      label: "Saved Items",
      to: "/saved-items",
      icon: BookmarkCheck,
    },
    {
      id: "myclasses",
      label: "My Classes",
      to: "/my-classes",
      icon: GraduationCap,
    },
  ],
  footer: {
    to: "/workspace/volunteer",
    label: "Switch to Workspace",
    className: "bg-[#32A8FF] [a]:hover:bg-[#1E90FF]",
    spaceId: "workspace",
    switchingLabel: "Switching to Workspace…",
    intro: {
      icon: BriefcaseBusiness,
      title: "Welcome to your Workspace",
      description:
        "This is where you manage everything you post to the community. Here's what you can do:",
      items: workspaceNavItems.map(({ label, icon, to }) => ({
        label,
        icon,
        to,
      })),
      confirmLabel: "Go to Workspace",
    },
  },
};

export const workSpaceSidebarConfig: AppSidebarProps = {
  roleLabel: "Creator",
  roleDescription:
    "You're in Workspace, where you manage what you post to the community: volunteer roles, launchpad projects, discussions, courses, events and voices.",
  items: workspaceNavItems,
  headerAccentSrc: "/images/workspace-icon.png",
  footer: {
    to: "/myspace",
    label: "Switch to My space",
    className: "bg-[#0b57d0] [a]:hover:bg-[#0b57d0]/90",
    spaceId: "myspace",
    switchingLabel: "Switching to My Space…",
  },
};
