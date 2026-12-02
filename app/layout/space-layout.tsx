import { useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router";
import AppSidebar, { type AppSidebarProps } from "~/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { TooltipProvider } from "~/components/ui/tooltip";

/**
 * The content area scrolls itself, not the window, so the root
 * `<ScrollRestoration>` never touches it. Without this, a page opened from the
 * sidebar starts at the previous page's scroll offset. New pages start at the
 * top; back/forward returns to where that entry was left. Search-param changes
 * on the same page (filters, tabs) keep their position.
 */
function useInsetScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const insetRef = useRef<HTMLElement | null>(null);
  const positions = useRef(new Map<string, number>());
  const previous = useRef({ key: location.key, pathname: location.pathname });

  useLayoutEffect(() => {
    const inset = insetRef.current;
    const prev = previous.current;
    if (!inset || prev.key === location.key) return;

    positions.current.set(prev.key, inset.scrollTop);
    previous.current = { key: location.key, pathname: location.pathname };

    if (navigationType === "POP") {
      inset.scrollTop = positions.current.get(location.key) ?? 0;
    } else if (prev.pathname !== location.pathname) {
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
