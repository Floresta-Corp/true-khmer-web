import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigation, useSearchParams } from "react-router";
import { normalizeVolunteerSearch } from "~/features/volunteer/lib/volunteer-search";
import { debounce } from "~/lib/utils";

const SEARCH_DELAY_MS = 300;

/** The search the loader runs for these params. */
const readSearch = (params: URLSearchParams) =>
  normalizeVolunteerSearch(params.get("search") ?? "");

/** Keeps the search box and filters in step with the URL. */
export function useVolunteerFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const { pathname } = useLocation();
  const [searchValue, setSearchValue] = useState(() =>
    readSearch(searchParams),
  );
  // The params last asked for. These run ahead of `searchParams` while a
  // navigation loads, so a second change does not undo the first.
  const requestedParamsRef = useRef(searchParams);

  const requestParams = (params: URLSearchParams) => {
    requestedParamsRef.current = params;
    setSearchParams(params, { replace: true });
  };

  const runSearchRef = useRef(() => {});
  const debouncedSearch = useMemo(
    () => debounce(() => runSearchRef.current(), SEARCH_DELAY_MS),
    [],
  );

  const isLeavingPage =
    navigation.location !== undefined &&
    navigation.location.pathname !== pathname;

  useEffect(() => {
    runSearchRef.current = () => {
      // Searching now would interrupt the navigation the user just started.
      if (isLeavingPage) return;
      const search = normalizeVolunteerSearch(searchValue);
      if (search === readSearch(requestedParamsRef.current)) return;
      updateParams({});
    };
  });

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  useEffect(() => {
    const requested = readSearch(requestedParamsRef.current);
    const current = readSearch(searchParams);
    requestedParamsRef.current = searchParams;
    // Only follow the URL when something other than this search box changed it,
    // otherwise a finished search would overwrite what was typed since.
    if (current === requested) return;
    debouncedSearch.cancel();
    setSearchValue(current);
  }, [searchParams, debouncedSearch]);

  /** Applies filter changes together with the text currently in the box. */
  const updateParams = (changes: Record<string, string | undefined>) => {
    debouncedSearch.cancel();
    const params = new URLSearchParams(requestedParamsRef.current);
    const search = normalizeVolunteerSearch(searchValue);
    Object.entries({ search, ...changes }).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    requestParams(params);
  };

  const changeSearch = (value: string) => {
    setSearchValue(value);
    debouncedSearch();
  };

  const clearAll = () => {
    debouncedSearch.cancel();
    setSearchValue("");
    requestParams(new URLSearchParams());
  };

  return { searchParams, searchValue, changeSearch, updateParams, clearAll };
}
