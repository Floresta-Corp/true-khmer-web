import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";

/**
 * Submit handler for a site-search form whose input is named `q`. A blank or
 * spaces-only query goes nowhere: the input is cleared and keeps focus.
 * Anything else opens /search with the query trimmed; repeating the search
 * already on screen replaces the history entry instead of adding a Back step.
 *
 * The form should still be a GET to /search, so it works before hydration.
 */
export function useSiteSearchSubmit() {
  const navigate = useNavigate();
  const location = useLocation();

  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("q");
    if (!(input instanceof HTMLInputElement)) return;

    const q = input.value.trim();
    if (!q) {
      input.value = "";
      input.focus();
      return;
    }

    // Compare the parsed query, not the raw URL: `%20` and `+` are the same
    // space, and the loader trims what it shows.
    const shownQuery = new URLSearchParams(location.search).get("q")?.trim();
    navigate(`/search?${new URLSearchParams({ q })}`, {
      replace: location.pathname === "/search" && shownQuery === q,
    });
  };
}
