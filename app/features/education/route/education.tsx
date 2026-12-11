import { useCallback, useEffect, useMemo, useState } from "react";
import { useLoaderData, useSearchParams } from "react-router";
import { useLocation, useNavigation } from "~/lib/i18n/navigation";
import { motion, useReducedMotion } from "motion/react";
import { debounce } from "~/lib/utils";
import { useCourseSaves } from "../hooks/use-course-saves";
import { CourseCategoryRow } from "../components/course-category-row";
import { CourseSection } from "../components/course-section";
import { CourseSectionSkeleton } from "../components/course-card-skeleton";
import { EducationHero } from "../components/education-hero";
import { EducationPage } from "../components/education-page";
import { educationLoader } from "../services/education.loader";
import type { Route } from "./+types/education";
import { metaOrigin, pageMeta } from "~/lib/seo";
import { breadcrumbJsonLd } from "~/lib/seo/structured-data";

export const loader = educationLoader;

export function meta(args: Route.MetaArgs) {
  return pageMeta(args, {
    title: "Education",
    description:
      "Free online classes in business, tech, design and trades, taught by experienced Cambodian professionals.",
    jsonLd: [
      breadcrumbJsonLd(metaOrigin(args), [
        { name: "Home", path: "/" },
        { name: "Education", path: "/education" },
      ]),
    ],
  });
}

export default function EducationHubPage() {
  const {
    displayName,
    categories,
    isFiltering,
    results,
    trending,
    recent,
    allCourses,
    search,
    categoryId,
    selectedCategoryName,
  } = useLoaderData<typeof loader>();
  const [, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const navigation = useNavigation();
  const duration = prefersReducedMotion ? 0 : 0.35;

  const [searchInput, setSearchInput] = useState(search);
  const isReloadingResults =
    navigation.state === "loading" &&
    navigation.location?.pathname === location.pathname;

  const listed = useMemo(
    () => [...trending, ...recent, ...allCourses, ...results],
    [trending, recent, allCourses, results],
  );
  const { savedCourseIds, toggleSave } = useCourseSaves(listed);

  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === "") next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const debouncedSearch = useMemo(
    () =>
      debounce((value: string) => {
        updateParams({ search: value || null });
      }, 300),
    [updateParams],
  );

  useEffect(() => {
    if (searchInput === search) return;
    debouncedSearch(searchInput);
  }, [searchInput, search, debouncedSearch]);

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const resultsHeading = search
    ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${search}”`
    : (selectedCategoryName ?? "Results");

  return (
    <EducationPage>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration }}
      >
        <EducationHero
          displayName={displayName}
          search={searchInput}
          onSearchChange={setSearchInput}
          onSearchSubmit={() => {
            debouncedSearch.cancel();
            updateParams({ search: searchInput || null });
          }}
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration, delay: prefersReducedMotion ? 0 : 0.08 }}
      >
        <CourseCategoryRow
          categories={categories}
          activeCategoryId={categoryId}
          onSelect={(nextCategoryId) =>
            updateParams({ categoryId: nextCategoryId })
          }
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration, delay: prefersReducedMotion ? 0 : 0.16 }}
      >
        {isReloadingResults ? (
          <CourseSectionSkeleton />
        ) : isFiltering ? (
          <CourseSection
            title={resultsHeading}
            courses={results}
            emptyMessage="No classes match that search yet."
            savedCourseIds={savedCourseIds}
            onToggleSave={toggleSave}
          />
        ) : (
          <>
            <CourseSection
              title="Trending Classes"
              courses={trending}
              viewAllTo="/education/all?sort=popular"
              savedCourseIds={savedCourseIds}
              onToggleSave={toggleSave}
            />
            <CourseSection
              title="Recently Added"
              courses={recent}
              viewAllTo="/education/all?sort=newest"
              savedCourseIds={savedCourseIds}
              onToggleSave={toggleSave}
            />
            <CourseSection
              title="All Courses"
              courses={allCourses}
              viewAllTo="/education/all"
              savedCourseIds={savedCourseIds}
              onToggleSave={toggleSave}
            />
          </>
        )}
      </motion.div>
    </EducationPage>
  );
}
