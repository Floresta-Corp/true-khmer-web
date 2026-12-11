import { myApplicationsLoader } from "../services/my-applications.loader";
import { myApplicationAction } from "../services/my-application.action";
import MyApplicationRightSidebar from "../components/section/my-application-right-sidebar";
import MyApplicationCardList from "../components/section/my-application-card-list";
import MyApplicationMainContentHeader from "../components/section/my-application-main-content-header";
import MyApplicationPendingApprove from "../components/my-application-pending-approve";
import { useSearchParams } from "react-router";
import { Link } from "~/lib/i18n/navigation";
import { AnimatePresence } from "motion/react";
import WorkSpacePageLayout from "~/layout/workspace-page-layout";
import { ChevronLeft } from "lucide-react";

export const loader = myApplicationsLoader;
export const action = myApplicationAction;

export function meta() {
  return [{ title: "My Applications | True Khmer" }];
}

export default function MyApplicationPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("filter");

  return (
    <WorkSpacePageLayout
      title="My Applications"
      subtitle="Keep track of your submitted applications and project involvement."
    >
      <div className="flex flex-col gap-8 rounded-2xl bg-white p-4 sm:p-6 lg:p-8 dark:bg-slate-900">
        <MyApplicationPendingApprove />

        <div className="flex w-full flex-col gap-10 xl:flex-row xl:items-start xl:gap-14">
          <div className="min-w-0 flex-1 space-y-8">
            <AnimatePresence mode="wait">
              {initialTab === "approved" ? (
                <Link
                  key="my-application-back-link"
                  to="/my-applications"
                  className="flex items-center gap-1 text-sm font-bold text-[#1A73E8] transition-colors hover:text-[#1557B0]"
                >
                  <ChevronLeft className="size-4" />
                  Back to Dashboard
                </Link>
              ) : (
                <MyApplicationMainContentHeader key="my-application-main-content-header" />
              )}
            </AnimatePresence>
            <MyApplicationCardList />
          </div>
          <div className="w-full xl:w-85 xl:shrink-0">
            <MyApplicationRightSidebar />
          </div>
        </div>
      </div>
    </WorkSpacePageLayout>
  );
}
