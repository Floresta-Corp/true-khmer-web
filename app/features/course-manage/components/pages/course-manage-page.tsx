import { useLoaderData, useSearchParams } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { CourseManageHeader } from "../course-manage-header";
import { CourseManageTabs } from "../course-manage-tabs";
import { CourseKpiCards } from "../overview/course-kpi-cards";
import { CoursePerformanceChart } from "../overview/course-performance-chart";
import { StudentProgressCard } from "../overview/student-progress-card";
import { AnalyticsTab } from "../tabs/analytics-tab";
import { ContentTab } from "../tabs/content-tab";
import { ReviewStatusCard } from "../review-status-card";
import { ReviewTab } from "../tabs/review-tab";
import { StudentsTab } from "../tabs/students-tab";
import {
  ManageTabSchema,
  STUDENT_PAGE_SIZE,
  type ManageTab,
} from "~/features/course-manage/types";
import type { loader } from "../../route/course-manage.$id";

export default function CourseManagePage() {
  const {
    course,
    overview,
    trends,
    curriculum,
    students,
    reviews,
    reviewPages,
    reviewTotal,
    ratingBreakdown,
    reviewStages,
    analytics,
  } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const tab: ManageTab = ManageTabSchema.catch("overview").parse(
    searchParams.get("tab") ?? "overview",
  );

  const setTab = (next: ManageTab) => {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next === "overview") params.delete("tab");
        else params.set("tab", next);
        return params;
      },
      { replace: true },
    );
  };

  return (
    // Same frame and single fade as WorkSpacePageLayout; the course header
    // carries its own cover, stats and actions.
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="mx-auto w-full max-w-7xl px-4 pt-4 pb-12 sm:px-6 sm:pt-8 md:pt-10 lg:px-8"
    >
      <CourseManageHeader
        course={course}
        learnerCount={overview.totalLearners}
      />
      <CourseManageTabs active={tab} onChange={setTab} />

      {tab === "overview" && (
        <div className="flex flex-col gap-6">
          <CourseKpiCards overview={overview} />
          {/* 1.6fr : 1fr, as the design's grid specifies. */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[1.6fr_1fr]">
            <CoursePerformanceChart trends={trends} />
            <StudentProgressCard
              total={overview.totalLearners}
              segments={overview.progress}
              courseId={course.id}
            />
          </div>

          {/* A course that has never been submitted has no pipeline to show. */}
          {(course.status !== "DRAFT" || course.rejectionNote) && (
            <ReviewStatusCard
              stages={reviewStages}
              status={course.status}
              rejectionNote={course.rejectionNote}
            />
          )}
        </div>
      )}

      {tab === "content" && (
        <ContentTab courseId={course.id} curriculum={curriculum} />
      )}

      {tab === "students" && (
        <StudentsTab
          courseId={course.id}
          courseTitle={course.title}
          initial={students}
          pageSize={STUDENT_PAGE_SIZE}
        />
      )}

      {tab === "analytics" && (
        <AnalyticsTab
          analytics={analytics}
          trends={trends}
          ratingBreakdown={ratingBreakdown}
          rating={overview.rating ?? 0}
          reviewCount={overview.reviewCount}
        />
      )}

      {tab === "review" && (
        <ReviewTab
          courseId={course.id}
          status={course.status}
          rating={overview.rating ?? 0}
          reviewCount={overview.reviewCount}
          reviews={reviews}
          total={reviewTotal}
          pages={reviewPages}
        />
      )}
    </motion.div>
  );
}
