import type { LoaderFunctionArgs } from "react-router";
import { getUser, getUserId } from "~/lib/server/session.server";
import { isResourceUnavailable } from "~/lib/server/api-client.server";
import { GetLaunchpadProjectsPaginated } from "~/api/launchpad/launchpad.server";
import {
  getPublicVolunteerOpportunities,
  getVolunteerOpportunities,
} from "~/api/volunteer/volunteer.server";
import { getPlumpiEvents } from "~/api/events/events.server";
import { EventListItemSchema } from "~/features/events/types/events";
import { getPublicQuestionPagination } from "~/api/forum/forum-question.server";
import { getPublicBlogPosts } from "~/api/blog/blog-public.server";
import { listPublicCourses } from "~/api/education/education.server";
import { toCourseSummary } from "~/features/education/lib/map-catalog";
import { featuresContext } from "~/lib/server/features.server";

const LAUNCHPAD_LIMIT = 4;
const VOLUNTEER_LIMIT = 12;
const DISCUSSION_LIMIT = 2;
const BLOG_POST_LIMIT = 4;
const EVENT_LIMIT = 4;
const COURSE_LIMIT = 4;

/** Runs `load` only when the area is switched on; null hides its section. */
function whenEnabled<T>(enabled: boolean, load: () => Promise<T>) {
  return enabled ? load() : Promise.resolve(null);
}

export async function homeLoader({ request, context }: LoaderFunctionArgs) {
  const userId = await getUserId(request);
  // Read once per request by the root middleware.
  const features = context.get(featuresContext);

  const [
    user,
    launchpads,
    volunteers,
    discussions,
    blogPosts,
    events,
    courses,
  ] = await Promise.all([
    getUser(request),
    whenEnabled(features.launchpad, () => loadLaunchpads(request)),
    whenEnabled(features.volunteer, () => loadVolunteers(request, userId)),
    whenEnabled(features.forum, () => loadDiscussions(request)),
    whenEnabled(features.khmer_voices, () => loadBlogPosts(request)),
    whenEnabled(features.events, () => loadEvents(request)),
    whenEnabled(features.education, () => loadCourses(request)),
  ]);

  return {
    user,
    launchpads,
    volunteers,
    discussions,
    blogPosts,
    events,
    courses,
  };
}

async function loadDiscussions(request: Request) {
  return safe(async () => {
    const result = await getPublicQuestionPagination(request, {
      limit: DISCUSSION_LIMIT,
      isTrending: true,
    });
    return result?.data?.questions ?? [];
  }, []);
}

async function loadLaunchpads(request: Request) {
  return safe(async () => {
    const result = await GetLaunchpadProjectsPaginated(request, {
      limit: LAUNCHPAD_LIMIT,
    });
    return result.launchpads;
  }, []);
}

async function loadVolunteers(request: Request, userId: string | null) {
  return safe(async () => {
    const filter = { limit: VOLUNTEER_LIMIT };
    const result = userId
      ? await getVolunteerOpportunities(request, filter)
      : await getPublicVolunteerOpportunities(request, filter);
    return result?.data?.opportunities ?? [];
  }, []);
}

async function loadBlogPosts(request: Request) {
  return safe(async () => {
    const result = await getPublicBlogPosts(request, {
      pageSize: BLOG_POST_LIMIT,
    });
    return result?.data?.data ?? [];
  }, []);
}

async function loadEvents(request: Request) {
  return safe(async () => {
    const result = await getPlumpiEvents(request, {
      limit: EVENT_LIMIT,
      status: "PUBLISHED",
      visibility: "LISTED",
      startDate: new Date().toISOString(),
      sortBy: "startAt",
      sortOrder: "asc",
    });

    return (result?.data?.events ?? []).flatMap((event) => {
      const parsed = EventListItemSchema.safeParse(event);
      if (!parsed.success) {
        console.error("Skipped a malformed Plumpi event row:", parsed.error);
        return [];
      }
      return [parsed.data];
    });
  }, []);
}

async function loadCourses(request: Request) {
  return safe(async () => {
    /* The homepage row is titled "Trending classes", so it has to be the same
       popularity-ordered query the education hub's Trending Classes row uses —
       the newest page is a different set of courses. */
    const result = await listPublicCourses(request, {
      page: 1,
      limit: COURSE_LIMIT,
      sortBy: "popular",
    });
    return (result?.data?.courses ?? []).map(toCourseSummary);
  }, []);
}

/**
 * The homepage is a set of independent sections, so a failing one shows its
 * fallback rather than blanking the page. An unavailable service logs a single
 * line; anything else — an auth or validation fault — still throws, because
 * those are bugs rather than outages.
 */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isResourceUnavailable(error, "a homepage section")) return fallback;
    throw error;
  }
}
