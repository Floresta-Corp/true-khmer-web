import { Link, useLocation } from "~/lib/i18n/navigation";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";
import {
  Mail,
  LayoutDashboard,
  HeartHandshake,
  Calendar,
  MessagesSquare,
  House,
  BriefcaseBusiness,
  GraduationCap,
  TvMinimalPlay,
  UserRound,
  CircleUser,
  ClipboardPen,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import NotificationBellPopOver from "~/components/notification-bell-pop-over";
import { cn } from "~/lib/utils";
import type { AuthenticatedUser } from "~/lib/server/types";
import ProfileDropDown from "./profile-dropdown";
import LogoSvg from "~/components/icons/logoSvg";
import { LanguageSwitcher } from "~/components/language-switcher";
import MobileNavSheet from "~/components/mobile-nav-sheet";
import { useIsPathEnabled } from "~/hooks/use-features";
import {
  mySpaceSidebarConfig,
  useWorkspaceEntryPath,
  workSpaceSidebarConfig,
} from "~/components/app-sidebar";

interface NavbarProps {
  user: AuthenticatedUser | null;
  loginRedirectTo?: string;
}

type NavLink = {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  hide?: boolean;
  forceActive?: boolean;
  isSection?: boolean;
};

const MYSPACE_SECTION_PATHS = [
  "/myspace",
  "/community-standing",
  "/edit-profile",
  "/my-applications",
  "/my-ticket",
  "/saved-items",
  "/my-classes",
];
const WORKSPACE_SECTION_PATHS = ["/workspace", "/my-events", "/course-listing"];

function isInSection(pathname: string, sectionPaths: string[]) {
  return sectionPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

const LAST_SECTION_STORAGE_KEY = "navbar:last-section";
type NavSection = "myspace" | "workspace";

export function Navbar({ user, loginRedirectTo }: NavbarProps) {
  const location = useLocation();
  const { t } = useTranslation();

  const isInMySpace = isInSection(location.pathname, MYSPACE_SECTION_PATHS);
  const isInWorkspace = isInSection(location.pathname, WORKSPACE_SECTION_PATHS);

  const [lastSection, setLastSection] = useState<NavSection>("myspace");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(LAST_SECTION_STORAGE_KEY);
    if (stored === "myspace" || stored === "workspace") {
      setLastSection(stored);
    }
  }, []);

  useEffect(() => {
    const currentSection: NavSection | null = isInMySpace
      ? "myspace"
      : isInWorkspace
        ? "workspace"
        : null;
    if (currentSection) {
      setLastSection(currentSection);
      window.localStorage.setItem(LAST_SECTION_STORAGE_KEY, currentSection);
    }
  }, [isInMySpace, isInWorkspace]);
  const isInSpaceSection = isInMySpace || isInWorkspace;

  const activeSection: NavSection = isInMySpace
    ? "myspace"
    : isInWorkspace
      ? "workspace"
      : lastSection;

  const workspaceEntry = useWorkspaceEntryPath();
  const sectionLink: NavLink =
    activeSection === "myspace"
      ? {
          to: "/myspace",
          label: t("my_space"),
          icon: UserRound,
          forceActive: isInMySpace,
          isSection: true,
        }
      : {
          // The first Workspace page that is switched on; hidden if none is.
          to: workspaceEntry ?? "/workspace",
          label: t("workspace"),
          icon: LayoutDashboard,
          forceActive: isInWorkspace,
          isSection: true,
          hide: !workspaceEntry,
        };

  const isPathEnabled = useIsPathEnabled();
  // Areas switched off in tk-admin drop out of the menus.
  const withFeatureSwitches = (links: NavLink[]) =>
    links.map((link) =>
      link.hide || isPathEnabled(link.to) ? link : { ...link, hide: true },
    );

  const navLinks: NavLink[] = withFeatureSwitches([
    { ...sectionLink, hide: !user || sectionLink.hide },
    { to: "/", label: t("home"), icon: House },

    { to: "/forum", label: t("forum"), icon: MessagesSquare },

    { to: "/volunteer", label: t("volunteer"), icon: HeartHandshake },
    { to: "/launchpad", label: t("launchpad"), icon: BriefcaseBusiness },
    { to: "/events", label: t("events"), icon: Calendar },
    { to: "/education", label: t("education"), icon: GraduationCap },
    { to: "/khmer-voices", label: t("khmer_voices_2"), icon: ClipboardPen },
    // { to: "/about", label: "About", icon: CircleUser, hide: !!user },
    { to: "/poc", label: t("poc"), icon: TvMinimalPlay, hide: true },
  ]);
  // The bottom bar holds five; Khmer Voices fills the last slot when
  // Launchpad is off (or for visitors, who have no Workspace item).
  const mobileNavLinks: NavLink[] = withFeatureSwitches([
    { ...sectionLink, hide: !user || sectionLink.hide },
    { to: "/", label: t("home"), icon: House },
    { to: "/forum", label: t("forum"), icon: MessagesSquare },
    { to: "/volunteer", label: t("volunteer"), icon: HeartHandshake },
    { to: "/launchpad", label: t("launchpad"), icon: BriefcaseBusiness },
    { to: "/khmer-voices", label: t("voices"), icon: ClipboardPen },
  ])
    .filter((link) => !link.hide)
    .slice(0, 5);

  const mobileSpaceNav = !user
    ? null
    : activeSection === "myspace"
      ? { label: t("my_space"), ...mySpaceSidebarConfig }
      : { label: t("workspace"), ...workSpaceSidebarConfig };

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-white shadow-sm after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-[#f1f5f9]">
        <div
          className={cn(
            "flex h-(--navbar-height) w-full items-center justify-between gap-2 px-4 transition-[padding] duration-400 ease-out motion-reduce:transition-none sm:px-6 md:gap-4",
            isInSpaceSection
              ? "md:px-10"
              : "md:px-8 lg:px-[max(2rem,calc((100%-87.5rem)/2+0.5rem))]",
          )}
        >
          <div className="flex shrink-0 items-center gap-1">
            <MobileNavSheet
              navLinks={navLinks}
              spaceNav={mobileSpaceNav}
              user={user}
              loginRedirectTo={loginRedirectTo}
              open={mobileNavOpen}
              onOpenChange={setMobileNavOpen}
            />
            <Link to="/" className="flex items-center gap-2">
              <LogoSvg
                width={102}
                height={40}
                className="h-9 w-auto md:h-10"
                aria-label={t("true_khmer")}
              />
            </Link>
          </div>

          <nav className="hidden items-center gap-2 md:flex lg:gap-5">
            {navLinks.map((link) => {
              const isSectionLink = !!link.isSection;
              const isActive =
                link.forceActive ??
                (link.to === "/"
                  ? location.pathname === "/"
                  : location.pathname === link.to ||
                    location.pathname.startsWith(`${link.to}/`));
              if (link.hide) return null;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    "group relative flex items-center gap-1 text-xs text-[#344256] transition-colors duration-200 lg:gap-1.5 lg:text-sm",
                    isSectionLink &&
                      "mr-1 border-r border-[#c8d6e5] pr-3 lg:pr-6",
                    isActive ? "text-blue-600" : "hover:text-blue-600",
                  )}
                >
                  {isSectionLink && (
                    <link.icon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                  )}

                  <span className="relative grid">
                    <span
                      aria-hidden
                      className="invisible col-start-1 row-start-1 font-semibold"
                    >
                      {link.label}
                    </span>
                    <span
                      className={cn(
                        "col-start-1 row-start-1",
                        isActive && "font-semibold",
                      )}
                    >
                      {link.label}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -bottom-1 left-0 h-0.5 w-full origin-center rounded-full bg-blue-600 transition-transform duration-200 ease-out",
                        isActive
                          ? "scale-x-100"
                          : "scale-x-0 group-hover:scale-x-100",
                      )}
                    />
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 lg:gap-4">
            {/* Phones switch from the ☰ menu. */}
            <LanguageSwitcher className="hidden md:inline-flex" />
            {user ? (
              <>
                <NotificationBellPopOver />
                <ProfileDropDown user={user} />
              </>
            ) : (
              <div className="hidden items-center gap-1.5 md:flex lg:gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 text-xs lg:px-3 lg:text-sm"
                  asChild
                >
                  <Link
                    to={`/login?redirectTo=${encodeURIComponent(loginRedirectTo || "/")}`}
                  >
                    {t("sign_in")}
                  </Link>
                </Button>
                <Button
                  size="sm"
                  asChild
                  className="lg:size-lg bg-linear-to-r from-[#0082e1] to-[#5ab9ff] px-2.5 text-xs text-white hover:from-[#0078d2] hover:to-[#4aaef8] lg:px-4 lg:text-sm"
                >
                  <Link to="/register">{t("join_the_community")}</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="fixed right-3 bottom-2.5 left-3 z-50 rounded-[24px] border-t border-gray-200 bg-white shadow-[0_-2px_10px_rgba(0,0,0,0.05)] md:hidden">
        <div className="flex h-16 items-center justify-around gap-1.5 px-4">
          {mobileNavLinks.map((link) => {
            if (link.hide) return null;
            const isActive =
              link.forceActive ??
              (link.to === "/"
                ? location.pathname === "/"
                : location.pathname === link.to ||
                  location.pathname.startsWith(`${link.to}/`));
            const itemClassName = cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold transition-colors",
              isActive ? "text-blue-600" : "text-gray-400",
            );
            const itemContent = (
              <>
                <link.icon
                  className={cn("h-5 w-5", isActive ? "stroke-[2.5]" : "")}
                />
                <span>{link.label}</span>
              </>
            );
            if (link.forceActive) {
              return (
                <button
                  key={link.to}
                  type="button"
                  aria-label={t("open_label_menu", { label: link.label })}
                  onClick={() => setMobileNavOpen(true)}
                  className={itemClassName}
                >
                  {itemContent}
                </button>
              );
            }
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileNavOpen(false)}
                className={itemClassName}
              >
                {itemContent}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
