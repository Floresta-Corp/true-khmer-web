/**
 * React Router's navigation, in the page's language.
 *
 * Import Link, NavLink, Navigate, useNavigate and useLocation from here, not
 * from "react-router":
 *   - links and navigations to app paths keep the page's language, so
 *     <Link to="/forum"> on a Khmer page goes to /km/forum;
 *   - useLocation() and useNavigation().location report the path without the
 *     language prefix, so checks like pathname.startsWith("/forum") or
 *     navigation.location?.pathname === "/events" work in every language.
 */
import { forwardRef, useCallback, useMemo } from "react";
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  Navigate as RouterNavigate,
  useLocation as useRouterLocation,
  useNavigate as useRouterNavigate,
  useNavigation as useRouterNavigation,
  type LinkProps,
  type Location,
  type NavigateFunction,
  type NavigateOptions,
  type NavigateProps,
  type NavLinkProps,
  type Navigation,
  type To,
} from "react-router";

import { localizePath, splitLocalePath, type Locale } from "./locale";

/** The language of the current page, from its URL. */
export function useLocale(): Locale {
  return splitLocalePath(useRouterLocation().pathname).locale;
}

export function localizeTo(to: To, locale: Locale): To {
  if (typeof to === "string") return localizePath(to, locale);
  if (to.pathname)
    return { ...to, pathname: localizePath(to.pathname, locale) };
  return to;
}

/** The location without the language prefix. */
export function useLocation(): Location {
  const location = useRouterLocation();
  const { pathname } = splitLocalePath(location.pathname);
  return pathname === location.pathname ? location : { ...location, pathname };
}

/**
 * The current path and query with the language prefix kept ("/km/forum?x=1"),
 * for values that leave the app's links, such as a `redirectTo` the server
 * sends the visitor back to after signing in.
 */
export function useCurrentPath(): string {
  const { pathname, search } = useRouterLocation();
  return `${pathname}${search}`;
}

/** The pending navigation, its location without the language prefix. */
export function useNavigation(): Navigation {
  const navigation = useRouterNavigation();
  return useMemo(() => {
    if (!navigation.location) return navigation;
    const { pathname } = splitLocalePath(navigation.location.pathname);
    return pathname === navigation.location.pathname
      ? navigation
      : ({
          ...navigation,
          location: { ...navigation.location, pathname },
        } as Navigation);
  }, [navigation]);
}

export function useNavigate(): NavigateFunction {
  const navigate = useRouterNavigate();
  const locale = useLocale();
  return useCallback(
    ((to: To | number, options?: NavigateOptions) =>
      typeof to === "number"
        ? navigate(to)
        : navigate(localizeTo(to, locale), options)) as NavigateFunction,
    [navigate, locale],
  );
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, ...props },
  ref,
) {
  const locale = useLocale();
  return <RouterLink ref={ref} to={localizeTo(to, locale)} {...props} />;
});

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  function NavLink({ to, ...props }, ref) {
    const locale = useLocale();
    return <RouterNavLink ref={ref} to={localizeTo(to, locale)} {...props} />;
  },
);

export function Navigate({ to, ...props }: NavigateProps) {
  const locale = useLocale();
  return <RouterNavigate to={localizeTo(to, locale)} {...props} />;
}
