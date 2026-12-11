import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useNavigationType } from "react-router";
import { useLocation } from "~/lib/i18n/navigation";
import AppSidebar, { type AppSidebarProps } from "~/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { TooltipProvider } from "~/components/ui/tooltip";

const insetScrollByEntry = new Map<string, number>();

function useInsetScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const insetRef = useRef<HTMLElement | null>(null);
  const entryKey = useRef(location.key);
  // null until the first run, so a fresh mount counts as a new page.
  const lastPathname = useRef<string | null>(null);

  // Record offsets as the user scrolls, while the page is still on screen.
  // Measuring at navigation time would read the incoming page instead, whose
  // shorter content has already clamped scrollTop.
  useEffect(() => {
    const inset = insetRef.current;
    if (!inset) return;
    const record = () => {
      insetScrollByEntry.set(entryKey.current, inset.scrollTop);
    };
    inset.addEventListener("scroll", record, { passive: true });
    return () => inset.removeEventListener("scroll", record);
  }, []);

  useLayoutEffect(() => {
    const inset = insetRef.current;
    if (!inset) return;
    const previousPathname = lastPathname.current;
    entryKey.current = location.key;
    lastPathname.current = location.pathname;

    if (navigationType === "POP") {
      inset.scrollTop = insetScrollByEntry.get(location.key) ?? 0;
    } else if (previousPathname !== location.pathname) {
      inset.scrollTop = 0;
    }
  }, [location.key, location.pathname, navigationType]);

  return insetRef;
}

/**
 * Shared layout for the myspace and workspace areas. Renders the sidebar from
 * the given config alongside a scrollable content area sized to the viewport
 * minus the navbar. Pass `children` to render a placeholder in the content area
 * instead of the matched route, e.g. a skeleton while a route loads.
 */
export default function SpaceLayout({
  sidebar,
  children,
}: {
  sidebar: AppSidebarProps;
  children?: React.ReactNode;
}) {
  const insetRef = useInsetScrollRestoration();

  return (
    <TooltipProvider>
      <SidebarProvider className="min-h-[calc(100vh-var(--navbar-height))]">
        <div className="flex h-[calc(100vh-var(--navbar-height))] w-full">
          <AppSidebar {...sidebar} />
          <SidebarInset
            ref={insetRef}
            className="flex h-[calc(100vh-var(--navbar-height))] flex-1 flex-col overflow-y-auto bg-[#f5f6f8]"
          >
            {children ?? <Outlet />}
          </SidebarInset>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
