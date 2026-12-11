import WorkSpacePageLayout from "~/layout/workspace-page-layout";
import PostingPagination from "../manage-volunteer-pagination";
import { useLoaderData, useNavigation, useSearchParams } from "react-router";
import ManagePostCard from "../card/manage-volunteer-card";
import ManagePostCardSkeleton from "../manage-volunteer-skeleton";
import ManagePostFilters from "../card/manage-volunteer-filter";
import type { ManagePostLoaderData } from "../../services/manage-volunteer.loader";
import type { ManagePost } from "../../types";
import CreateOpportunityDialog from "../dialog/manage-volunteer-button";
import { Plus } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import CloseRecruitmentModal from "../dropdown/close-recruiment-modal";
import MarkAsCompleteModal from "../dropdown/mark-as-complete-modal";

type FilterType =
  | "all"
  | "live"
  | "draft"
  | "in_progress"
  | "canceled"
  | "completed"
  | "filled";

const VALID_STATUS_VALUES = [
  "all",
  "live",
  "draft",
  "in_progress",
  "canceled",
  "completed",
  "filled",
] as const;

const SEARCH_DEBOUNCE_MS = 400;

function isValidStatus(value: string | null): value is FilterType {
  return (
    value !== null &&
    VALID_STATUS_VALUES.includes(value as (typeof VALID_STATUS_VALUES)[number])
  );
}
export type ManageVolunteerActionModal =
  | "CLOSE_RECRUITMENT"
  | "MARK_AS_COMPLETE";

interface ContextValue {
  setActionModal: (
    modal: ManageVolunteerActionModal | undefined,
    action: () => void,
  ) => void;
  closeModal: () => void;
  setActionLoading: (loading: boolean) => void;
}
const Context = createContext<ContextValue | null>(null);

export default function ManagePostingPage() {
  const [modal, setModal] = useState<ManageVolunteerActionModal | undefined>();
  const modalAction = useRef<() => void>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const onCloseModal = () => setModal(undefined);
  const onConfirmAction = () => modalAction.current?.();
  const modals: Record<ManageVolunteerActionModal, ReactNode> = useMemo(
    () => ({
      CLOSE_RECRUITMENT: (
        <CloseRecruitmentModal
          actionLoading={actionLoading}
          onClose={onCloseModal}
          onConfirm={onConfirmAction}
        />
      ),
      MARK_AS_COMPLETE: (
        <MarkAsCompleteModal
          actionLoading={actionLoading}
          onClose={onCloseModal}
          onConfirm={onConfirmAction}
        />
      ),
    }),
    [actionLoading],
  );
  const contextValue: ContextValue = useMemo(
    () => ({
      setActionModal: (modal, action) => {
        setModal(modal);
        modalAction.current = action;
      },
      closeModal: () => setModal(undefined),
      setActionLoading: (loading) => setActionLoading(loading),
    }),
    [],
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const { postings, pagination } = useLoaderData<ManagePostLoaderData>();
  const [filter, setFilter] = useState<FilterType>(() => {
    const rawFilter = searchParams.get("filter");
    return isValidStatus(rawFilter) ? rawFilter : "all";
  });
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") ?? "",
  );

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/workspace/volunteer";

  const isLastPage = pagination ? !pagination.hasNextPage : true;

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const rawFilter = searchParams.get("filter");
    setFilter(isValidStatus(rawFilter) ? rawFilter : "all");

    if (searchDebounce.current === null) {
      setSearchInput(searchParams.get("search") ?? "");
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
    };
  }, []);

  const applySearchParams = (
    update: (current: URLSearchParams) => URLSearchParams,
  ) => {
    setSearchParams((current) => update(new URLSearchParams(current)), {
      replace: true,
    });
  };

  const handleFilterChange = (value: FilterType) => {
    setFilter(value);
    applySearchParams((nextParams) => {
      if (!value || value === "all") {
        nextParams.delete("filter");
      } else {
        nextParams.set("filter", value);
      }
      nextParams.delete("page");
      return nextParams;
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);

    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      searchDebounce.current = null;
      applySearchParams((nextParams) => {
        if (value) {
          nextParams.set("search", value);
        } else {
          nextParams.delete("search");
        }
        nextParams.delete("page");
        return nextParams;
      });
    }, SEARCH_DEBOUNCE_MS);
  };

  return (
    <Context.Provider value={contextValue}>
      {modal && modals[modal]}
      <WorkSpacePageLayout
        title="My Volunteer"
        subtitle="Manage and monitor your volunteer opportunity postings."
        action={<CreateOpportunityDialog />}
      >
        <div className="mb-6 max-w-none">
          <ManagePostFilters
            filter={filter}
            searchInput={searchInput}
            onFilterChange={handleFilterChange}
            onSearchChange={handleSearchChange}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <ManagePostCardSkeleton key={i} />
            ))
          ) : (
            <>
              {postings.map((posting: ManagePost, index: number) => (
                <ManagePostCard
                  key={posting.id}
                  index={index}
                  posting={posting}
                />
              ))}
              {isLastPage && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.24 }}
                >
                  <CreateOpportunityDialog
                    trigger={
                      <button
                        type="button"
                        className="group flex h-full min-h-55 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-none p-5 outline-2 outline-gray-200 transition-all outline-dashed hover:bg-gray-50 hover:outline-blue-400"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-400 shadow-sm transition-colors group-hover:border-blue-400 group-hover:text-blue-500">
                          <Plus size={20} strokeWidth={2.5} />
                        </div>
                        <div className="text-center">
                          <p className="text-[15px] font-bold text-gray-500 transition-colors group-hover:text-blue-600">
                            New Opportunity
                          </p>
                          <p className="text-[12px] text-gray-400">
                            Start a new volunteer opportunity
                          </p>
                        </div>
                      </button>
                    }
                  />
                </motion.div>
              )}
            </>
          )}
        </div>

        <div className="mt-10 pb-10">
          <PostingPagination
            total={pagination?.total ?? postings.length}
            totalPages={pagination?.totalPages}
            pageSize={pagination?.limit ?? 6}
          />
        </div>
      </WorkSpacePageLayout>
    </Context.Provider>
  );
}
export function useManageVolunteer() {
  return useContext(Context);
}
