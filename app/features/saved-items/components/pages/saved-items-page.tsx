import { useCallback, useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import SavedItemsFilterBar from "../saved-items-filter-bar";
import SavedItemsGrid from "../saved-items-gride";
import type { loader } from "../../route/saved-items";
import type { SavedItemsLoaderData } from "~/features/saved-items/services/saved-items.loader";
import {
  type FilterId,
  type SavedItemCard,
  type SavedItemCounts,
  filterIdToItemType,
  SAVED_ITEM_FEATURE,
  SavedItemTypeSchema,
} from "~/features/saved-items/types";
import type { FeatureMap } from "~/lib/features";
import WorkSpacePageLayout from "~/layout/workspace-page-layout";
import { useFeatures } from "~/hooks/use-features";

/** The tab a URL selects; a switched-off area's tab falls back to "all". */
function getFilterFromParams(
  searchParams: URLSearchParams,
  features: FeatureMap,
): FilterId {
  return filterIdToItemType(searchParams.get("filter"), features) ?? "all";
}

export default function SaveItemPage() {
  const loaderData = useLoaderData<typeof loader>() as SavedItemsLoaderData;
  const [searchParams, setSearchParams] = useSearchParams();
  const listFetcher = useFetcher<typeof loader>();
  const unsaveFetcher = useFetcher();

  const [items, setItems] = useState<SavedItemCard[]>(loaderData.saveItem);
  const [counts, setCounts] = useState<SavedItemCounts>(loaderData.count);
  const features = useFeatures();
  // Saved items from areas switched off in tk-admin would link to pages that
  // answer 404, so they are hidden and left out of the total.
  const visibleItems = items.filter(
    (item) => features[SAVED_ITEM_FEATURE[item.type]],
  );
  const visibleTotal = SavedItemTypeSchema.options.reduce(
    (total, type) =>
      features[SAVED_ITEM_FEATURE[type]] ? total + counts[type] : total,
    0,
  );
  const [nextCursor, setNextCursor] = useState<string | null>(
    loaderData.nextCursor,
  );
  const [activeFilter, setActiveFilter] = useState<FilterId>(() =>
    getFilterFromParams(searchParams, features),
  );
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());

  const sentinelRef = useRef<HTMLDivElement>(null);
  const lastFetchUrl = useRef("");

  const buildUrl = useCallback((filter: FilterId, cursor?: string) => {
    const params = new URLSearchParams();
    if (filter !== "all") params.set("filter", filter);
    if (cursor) params.set("cursor", cursor);
    const search = params.toString();
    return `/saved-items${search ? `?${search}` : ""}`;
  }, []);

  // A filter change arriving through the URL (back button, shared link).
  useEffect(() => {
    const urlFilter = getFilterFromParams(searchParams, features);
    // A link to a switched-off area's tab: drop it from the URL as well.
    const rawFilter = searchParams.get("filter");
    if (rawFilter && rawFilter !== urlFilter && urlFilter === "all") {
      const params = new URLSearchParams(searchParams);
      params.delete("filter");
      setSearchParams(params, { replace: true, preventScrollReset: true });
    }
    if (urlFilter !== activeFilter) {
      setActiveFilter(urlFilter);
      setNextCursor(null);
      const url = buildUrl(urlFilter);
      lastFetchUrl.current = url;
      listFetcher.load(url);
    }
  }, [searchParams]);

  useEffect(() => {
    setItems(loaderData.saveItem);
    setCounts(loaderData.count);
    setNextCursor(loaderData.nextCursor);
  }, [loaderData]);

  useEffect(() => {
    const data = listFetcher.data as SavedItemsLoaderData | undefined;
    if (!data) return;

    if (lastFetchUrl.current.includes("cursor=")) {
      // Appending a page: the cursor is stable, but guard against a row that
      // moved across the boundary anyway.
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...data.saveItem.filter((i) => !seen.has(i.id))];
      });
    } else {
      setItems(data.saveItem);
    }

    setCounts(data.count);
    setNextCursor(data.nextCursor);
  }, [listFetcher.data]);

  const loadMore = useCallback(() => {
    if (listFetcher.state === "loading" || !nextCursor) return;
    const url = buildUrl(activeFilter, nextCursor);
    lastFetchUrl.current = url;
    listFetcher.load(url);
  }, [listFetcher.state, nextCursor, activeFilter, buildUrl]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: "300px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  const handleFilterChange = (id: FilterId) => {
    setActiveFilter(id);
    setNextCursor(null);

    const params = new URLSearchParams();
    if (id !== "all") params.set("filter", id);
    setSearchParams(params, { replace: true, preventScrollReset: true });

    const url = buildUrl(id);
    lastFetchUrl.current = url;
    listFetcher.load(url);
  };

  // Optimistic: the row leaves the grid and the counts drop immediately, and
  // the list is reloaded once the server confirms.
  const handleUnsave = useCallback(
    (item: SavedItemCard) => {
      setRemovingIds((prev) => new Set(prev).add(item.id));
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setCounts((prev) => ({
        ...prev,
        all: Math.max(0, prev.all - 1),
        [item.type]: Math.max(0, prev[item.type] - 1),
      }));

      unsaveFetcher.submit(
        { actionType: "unsave", type: item.type, itemId: item.itemId },
        { method: "post", action: "/saved-items" },
      );
    },
    [unsaveFetcher],
  );

  useEffect(() => {
    if (unsaveFetcher.state !== "idle" || !unsaveFetcher.data) return;
    setRemovingIds(new Set());

    const url = buildUrl(activeFilter);
    lastFetchUrl.current = url;
    listFetcher.load(url);
  }, [unsaveFetcher.state, unsaveFetcher.data]);

  return (
    <WorkSpacePageLayout
      title="Saved Items"
      subtitle={`Managing all your saved items across the platform (${visibleTotal} total).`}
    >
      {/* Filters sit under the title, like the Workspace list pages; beside
          it they squeezed the subtitle onto two lines. */}
      <div className="mb-6">
        <SavedItemsFilterBar
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
        />
      </div>

      <div className="min-w-0">
        <SavedItemsGrid
          activeFilter={activeFilter}
          items={visibleItems}
          removingIds={removingIds}
          onUnsave={handleUnsave}
          userId={loaderData.userId ?? undefined}
          isLoading={
            listFetcher.state !== "idle" &&
            !lastFetchUrl.current.includes("cursor=")
          }
        />

        {nextCursor && (
          <div ref={sentinelRef} className="flex justify-center py-8">
            {listFetcher.state === "loading" && (
              <Loader2 className="size-6 animate-spin text-slate-400" />
            )}
          </div>
        )}
      </div>
    </WorkSpacePageLayout>
  );
}
