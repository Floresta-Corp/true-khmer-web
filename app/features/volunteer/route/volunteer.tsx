import type { Route } from "./+types/volunteer";
import { VolunteerAvailableOpportunities } from "../components/pages/section/volunteer-available-opportunities";
import { VolunteerCategoriesSection } from "../components/pages/section/volunteer-categories-section";
import { motion, useReducedMotion } from "motion/react";
import VolunteerHeader from "../components/pages/section/volunteer-header";
import { volunteerLoader } from "~/features/volunteer/services/volunteer-loader";
import { useLoaderData, useRevalidator } from "react-router";
import { useNavigate } from "~/lib/i18n/navigation";
import { volunteerAction } from "~/features/volunteer/services/volunteer-action";
import { metaOrigin, pageMeta } from "~/lib/seo";
import { breadcrumbJsonLd } from "~/lib/seo/structured-data";

export const loader = volunteerLoader;
export const action = volunteerAction;

export function meta(args: Route.MetaArgs) {
  return pageMeta(args, {
    title: "Volunteer opportunities",
    description:
      "Give your time to causes across Cambodia — find a volunteer role that fits your skills and your schedule.",
    jsonLd: [
      breadcrumbJsonLd(metaOrigin(args), [
        { name: "Home", path: "/" },
        { name: "Volunteer", path: "/volunteer" },
      ]),
    ],
  });
}

export default function VolunteerPage() {
  const { categories, opportunities, locations, pagination } =
    useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const prefersReducedMotion = useReducedMotion();
  const duration = prefersReducedMotion ? 0 : 0.24;
  const sectionDelay = prefersReducedMotion ? 0 : 0.03;
  const reloadOpportunities = () => revalidator.revalidate();

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration, ease: "easeOut" as const }}
      className="min-h-screen bg-white"
    >
      <motion.div
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration, delay: 0, ease: "easeOut" as const }}
        className="will-change-transform"
      >
        <VolunteerHeader locations={locations || []} />
      </motion.div>

      {categories && categories.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration,
            delay: sectionDelay,
            ease: "easeOut" as const,
          }}
          className="will-change-transform"
        >
          <VolunteerCategoriesSection
            categories={categories || []}
            showAllCategory
            onClickCategory={(v) => {
              navigate(`/volunteer/all?categoryId=${v}`);
            }}
          />
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration,
          delay: sectionDelay * 2,
          ease: "easeOut" as const,
        }}
        className="will-change-transform"
      >
        <VolunteerAvailableOpportunities
          className="mb-10 w-full bg-white"
          containerClassName="site-container"
          opportunities={opportunities ?? []}
          pagination={pagination}
          onMutationComplete={() => reloadOpportunities()}
        />
      </motion.div>
    </motion.main>
  );
}
