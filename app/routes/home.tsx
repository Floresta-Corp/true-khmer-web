import type { Route } from "./+types/home";
import { useLoaderData } from "react-router";
import { homeLoader } from "~/features/home/services/home.loader";
import { homeAction } from "~/features/home/services/home.action";
import { HomeHeroSection } from "~/features/home/components/home-hero-section";
import { HomeWelcomeHeroSection } from "~/features/home/components/home-welcome-hero-section";
// Explore shortcuts are hidden on the homepage for now.
// import { HomeExploreSection } from "~/features/home/components/home-explore-section";
import { HomeTrustedBySection } from "~/features/home/components/home-trusted-by-section";
import { HomePillarsSection } from "~/features/home/components/home-pillars-section";
import {
  BlogFeed,
  CoursesFeed,
  DiscussionFeed,
  EventsFeed,
  LaunchpadFeed,
  VolunteerFeed,
} from "~/features/home/components/home-feed-sections";
import { metaOrigin, pageMeta, SITE } from "~/lib/seo";
import { webSiteJsonLd } from "~/lib/seo/structured-data";

export function meta(args: Route.MetaArgs) {
  return pageMeta(args, {
    title: `${SITE.name} — ${SITE.tagline}`,
    // The brand is already the whole title here; the suffix would repeat it.
    bareTitle: true,
    description:
      "Khmer for Khmer, together, taking an active role in shaping our Kingdom's future by supporting local talent, ventures, and initiatives.",
    // The WebSite entity belongs on the home page: it is what carries the
    // sitelinks search box under a brand result, and `pageMeta` has already
    // added the Organization node it points at.
    jsonLd: [webSiteJsonLd(metaOrigin(args))],
  });
}

export const loader = homeLoader;
export const action = homeAction;

export default function Home() {
  const {
    user,
    launchpads,
    volunteers,
    discussions,
    blogPosts,
    events,
    courses,
  } = useLoaderData<typeof loader>();

  return (
    <div className="bg-white">
      {user ? (
        // ── Authenticated: welcome hero + explore shortcuts + community feeds ──
        <>
          <HomeWelcomeHeroSection name={user.name} />
          {/* <HomeExploreSection /> */}
          {discussions ? <DiscussionFeed items={discussions} /> : null}
          {events ? <EventsFeed items={events} /> : null}
          {volunteers ? <VolunteerFeed items={volunteers} /> : null}
          {launchpads ? <LaunchpadFeed items={launchpads} /> : null}

          {/* <OpportunitiesFeed volunteers={volunteers} launchpads={launchpads} /> */}
          {courses ? <CoursesFeed items={courses} /> : null}
          {blogPosts ? <BlogFeed items={blogPosts} /> : null}
        </>
      ) : (
        // ── Guest: marketing hero + pillars, then the community feeds ──
        <>
          <HomeHeroSection />
          <HomeTrustedBySection />
          <HomePillarsSection />
          {discussions ? <DiscussionFeed items={discussions} /> : null}
          {events ? <EventsFeed items={events} /> : null}
          {volunteers ? <VolunteerFeed items={volunteers} /> : null}
          {launchpads ? <LaunchpadFeed items={launchpads} /> : null}
          {courses ? <CoursesFeed items={courses} /> : null}
          {blogPosts ? <BlogFeed items={blogPosts} /> : null}
        </>
      )}
    </div>
  );
}
