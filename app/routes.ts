import {
  type RouteConfig,
  type RouteConfigEntry,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

import { isLocalizablePath } from "./lib/i18n/locale";

const routes = [
  layout("layout/app-layout.tsx", [
    layout("layout/footer-layout.tsx", [
      index("routes/home.tsx"),
      route("about", "features/about/route/about.tsx"),
      route("support/contact-us", "features/contact/route/contact.tsx"),
      route("privacy", "features/legal/route/privacy.tsx"),
      route("terms", "features/legal/route/terms.tsx"),
      route("cookies", "features/legal/route/cookies.tsx"),
      route("community", "features/community/route/community.tsx"),
      route(
        "community/partner/:partnerId",
        "features/community/route/community.$partnerId.tsx",
      ),
      route("dashboard", "routes/dashboard.tsx"),
      route("profile", "routes/onboarding-profile.tsx"),
      route("messages", "routes/messages.tsx"),
      route("forum", "features/forum/route/forum.new.tsx"),
      route("forum/search", "features/forum/route/forum.search.tsx"),
      route("forum/detail/:questionId", "features/forum/route/forum.$id.tsx"),
      route("events", "features/events/routes/events.tsx"),
      route("events/all", "features/events/routes/events.all.tsx"),
      route("events/detail/:slug", "features/events/routes/events.$slug.tsx", [
        layout("features/events/routes/event-detail-sidebar-layout.tsx", [
          index("features/events/routes/event-detail-attend.tsx"),
          route("details", "features/events/routes/event-detail-details.tsx"),
        ]),
        route("programs", "features/events/routes/event-detail-programs.tsx"),
        route(
          "exhibitors",
          "features/events/routes/event-detail-exhibitors.tsx",
        ),
      ]),
      route("volunteer", "features/volunteer/route/volunteer.tsx"),
      route("volunteer/all", "features/volunteer/route/volunteer.all.tsx"),
      route(
        "volunteer/create",
        "features/volunteer/route/volunteer.create.tsx",
      ),
      route(
        "volunteer/detail/:id",
        "features/volunteer/route/volunteer.$id.tsx",
      ),
      route(
        "volunteer/edit/:id",
        "features/volunteer/route/volunteer.edit.$id.tsx",
      ),
      route("poc", "features/poc/route/poc.tsx"),
      route("campaign", "features/campaign/route/campaign.tsx"),
      route("education", "features/education/route/education.tsx"),
      route("education/all", "features/education/route/education.all.tsx"),
      route("education/:id", "features/education/route/education.$id.tsx"),
      route(
        "education/:id/quiz",
        "features/education/route/education.quiz.$id.tsx",
      ),
      route(
        "education/:id/certificate",
        "features/education/route/education.certificate.$id.tsx",
      ),
      route(
        "education/:id/complete",
        "features/education/route/education.complete.$id.tsx",
      ),
      route("khmer-voices", "features/blog/route/blog.tsx"),
      route("khmer-voices/:slug", "features/blog/route/blog.$slug.tsx"),
      route("launchpad", "features/launchpad/route/launchpad.tsx"),
      route("launchpad/all", "features/launchpad/route/launchpad.all.tsx"),
      route(
        "launchpad/create",
        "features/launchpad/route/launchpad.create.tsx",
      ),
      route(
        "launchpad/detail/:id",
        "features/launchpad/route/launchpad.$id.tsx",
      ),
      route(
        "launchpad/edit/:id",
        "features/launchpad/route/launchpad.edit.$id.tsx",
      ),
      route("profile/:id", "features/profile/route/profile.$id.tsx"),
    ]),
    route(
      "education/:id/learn",
      "features/education/route/education.learn.$id.tsx",
    ),
    route(
      "my-applications/detail/:sourceType/:postingId",
      "features/myspace/route/my-application.$sourceType.$postingId.tsx",
    ),
    route("settings", "features/settings/route/settings.tsx", [
      index("features/settings/route/settings.security.tsx"),
      route("2fa", "features/settings/route/settings.2fa.tsx"),
      route(
        "2fa/authenticator",
        "features/settings/route/settings.2fa.authenticator.tsx",
      ),
      route("2fa/email", "features/settings/route/settings.2fa.email.tsx"),
    ]),

    layout("layout/myspace-layout.tsx", [
      route("myspace", "features/myspace/route/myspace.tsx"),
      route(
        "community-standing",
        "features/myspace/route/community-standing.tsx",
      ),
      route("edit-profile", "features/myspace/route/edit-profile.tsx"),
      route("my-applications", "features/myspace/route/my-applications.tsx"),
      route("my-ticket", "features/my-tickets/route/my-tickets.tsx"),
      route("saved-items", "features/saved-items/route/saved-items.tsx"),
      route("my-classes", "features/my-classes/route/my-classes.tsx"),
    ]),

    layout("layout/workspace-layout.tsx", [
      route("workspace", "features/workspace/route/workspace.tsx"),
      route("my-events", "features/workspace/route/my-events.tsx"),
      route(
        "workspace/volunteer",
        "features/workspace/manage-volunteer/route/manage-volunteer.tsx",
      ),
      route(
        "workspace/launchpad",
        "features/workspace/manage-launchpad/route/manage-launchpad.tsx",
      ),
      route(
        "workspace/khmer-voices",
        "features/workspace/my-blog/route/my-blog.tsx",
      ),
      route(
        "workspace/khmer-voices/new",
        "features/workspace/my-blog/route/my-blog.new.tsx",
      ),
      route(
        "workspace/khmer-voices/:postId/edit",
        "features/workspace/my-blog/route/my-blog.$postId.edit.tsx",
      ),
      route(
        "course-listing",
        "features/course-listing/route/course-listing.tsx",
      ),
      route(
        "course-listing/:id",
        "features/course-manage/route/course-manage.$id.tsx",
      ),

      route(
        "course-listing/:id/students",
        "features/course-manage/route/course-manage.$id.students.ts",
      ),
      route(
        "course-listing/:id/students/:userId",
        "features/course-manage/route/course-manage.$id.students.$userId.ts",
      ),

      route(
        "course-listing/:id/reviews",
        "features/course-manage/route/course-manage.$id.reviews.ts",
      ),
      route(
        "workspace/volunteer/:id",
        "features/workspace/manage-volunteer/route/manage-volunteer.$id.tsx",
      ),
      route(
        "workspace/projects/:id",
        "features/workspace/manage-launchpad/route/manage-launchpad.$id.tsx",
      ),
    ]),
    route("notifications", "features/notifications/route/notifications.tsx"),
  ]),
  route(
    "workspace/khmer-voices/preview",
    "features/workspace/my-blog/route/my-blog.preview.tsx",
  ),
  route("education/create", "features/course-builder/route/course-builder.tsx"),
  route(
    "education/:id/edit",
    "features/course-builder/route/course-builder.$id.tsx",
  ),
  route("onboarding", "routes/onboarding/pages/layout.tsx", [
    index("routes/onboarding/pages/index.tsx"),
    route("profile", "routes/onboarding/pages/onboarding-profile.tsx"),
    route("interest", "routes/onboarding/pages/interest.tsx"),
    route("contribution", "routes/onboarding/pages/contribution.tsx"),
    route("tier", "routes/onboarding/pages/tier.tsx"),
  ]),
  route(
    "registration",
    "features/partner-registration/route/registration-layout.tsx",
    [
      index("features/partner-registration/route/registration-index.tsx"),
      route(
        "partner-registration",
        "features/partner-registration/route/partner-registration.tsx",
      ),
      route(
        "partner-registration/choose-package",
        "features/partner-registration/route/partner-packages.tsx",
      ),
      route(
        "partner-registration/choose-package/contact-person",
        "features/partner-registration/route/contact-person.tsx",
      ),
      route("successfully", "features/partner-registration/route/success.tsx"),
    ],
  ),
  route("tk-admin", "features/admin/layout/route/admin-layout.tsx", [
    index("features/admin/dashboard/route/admin-dashboard.tsx"),
    route(
      "manage-moderator/team",
      "features/admin/manage-moderator/route/manage-moderator.tsx",
    ),
    route(
      "content-moderator",
      "features/admin/contentmoderator/route/content-moderator.tsx",
    ),
    route("users", "features/admin/usermanagement/route/user-management.tsx"),
    route(
      "user/:userId",
      "features/admin/usermanagement/route/user-management.$userId.tsx",
    ),
    route(
      "notifications",
      "features/admin/notifications/route/admin-notifications.tsx",
    ),
    route(
      "registrations",
      "features/admin/registrations/route/registrations.tsx",
    ),
    route(
      "registrations/partner/:partnerId",
      "features/admin/registrations/route/registrations.partner.$partnerId.tsx",
    ),
    route("khmer-voices", "features/admin/blog/route/blog.tsx"),
    route(
      "khmer-voices/categories",
      "features/admin/blog/route/blog.categories.tsx",
    ),
    route("khmer-voices/review", "features/admin/blog/route/blog.review.tsx"),
    route("khmer-voices/:postId", "features/admin/blog/route/blog.$postId.tsx"),
    route("partners", "features/admin/partners/route/partners.tsx"),
    route("partners/new", "features/admin/partners/route/partners.new.tsx"),
    route(
      "partners/:partnerId",
      "features/admin/partners/route/partners.$partnerId.tsx",
    ),
    route(
      "partners/:partnerId/edit",
      "features/admin/partners/route/partners.$partnerId.edit.tsx",
    ),
    route(
      "notifications/broadcast",
      "features/admin/notifications/route/notification-broadcast.tsx",
    ),
    route(
      "account-settings",
      "features/admin/account-settings/route/account-settings.tsx",
    ),
    route(
      "admin-audit-log",
      "features/admin/admin-audit-log/route/admin-audit-log.tsx",
    ),
    route(
      "developer-clients",
      "features/admin/developer-clients/route/developer-clients.tsx",
    ),
    route(
      "feature-flags",
      "features/admin/feature-flags/route/feature-flags.tsx",
    ),
    route(
      "manage-forum",
      "features/admin/manage-content/route/manage-forum.tsx",
    ),
    route(
      "manage-forum/:questionId",
      "features/admin/manage-content/route/manage-forum.$questionId.tsx",
    ),
    route(
      "manage-launchpad",
      "features/admin/manage-content/route/manage-launchpad.tsx",
    ),
    route(
      "manage-launchpad/:launchpadId",
      "features/admin/manage-content/route/manage-launchpad.$launchpadId.tsx",
    ),
    route(
      "manage-volunteer",
      "features/admin/manage-content/route/manage-volunteer.tsx",
    ),
    route(
      "manage-volunteer/:opportunityId",
      "features/admin/manage-content/route/manage-volunteer.$opportunityId.tsx",
    ),
    route(
      "manage-education",
      "features/admin/manage-education/route/manage-education.tsx",
    ),
    route(
      "manage-education/:courseId",
      "features/admin/manage-education/route/manage-education.$courseId.tsx",
    ),
  ]),
  route(
    "tk-admin/admin-audit-log/export",
    "features/admin/admin-audit-log/route/admin-audit-log.export.tsx",
  ),
  route("tk-admin/login", "features/admin/auth/route/admin-login.tsx"),
  route("tk-admin/login/otp", "features/admin/auth/route/admin-login-otp.tsx"),
  route(
    "tk-admin/accept-invite",
    "features/admin/manage-moderator/route/accept-invite.tsx",
  ),
  route("tk-admin/logout", "features/admin/auth/route/admin-logout.tsx"),

  route("oauth/login", "features/oauth/route/oauth-login.tsx"),
  route("oauth/2fa", "features/oauth/route/oauth-2fa.tsx"),
  route("oauth/handoff", "features/oauth/route/oauth-handoff.tsx"),
  route("my-events/create", "features/workspace/route/my-events.create.tsx"),
  route(
    "my-events/:eventId",
    "features/workspace/route/my-events.$eventId.tsx",
  ),

  route("login", "routes/auth/pages/login.tsx"),
  route("login/2fa", "routes/auth/pages/login-2fa.tsx"),
  route("register", "routes/auth/pages/register.tsx"),
  route("signup", "routes/auth/pages/register.tsx", {
    id: "routes/auth/pages/signup",
  }),
  route("complete-signup", "routes/auth/pages/complete-signup.tsx"),
  route("forgot-password", "routes/auth/pages/forgot-password.tsx"),
  route(
    "forgot-password/check-email",
    "routes/auth/pages/forgot-password-check-email.tsx",
  ),
  route("reset-password", "routes/auth/pages/reset-password.tsx"),
  route("onboarding/completed", "routes/onboarding/pages/completed.tsx"),
  route("verify-otp", "routes/auth/pages/verify-otp.tsx"),
  route("logout", "routes/logout.tsx"),
  route("api/public/stats", "routes/api/api.public.stats.ts"),
  route("api/onboarding/cities", "routes/api/api.onboarding.cities.tsx"),
  route(
    "api/uploads/avatar/presign",
    "routes/api/api.uploads.avatar.presign.tsx",
  ),
  route(
    "api/admin/partners/:partnerId/logo-presign",
    "routes/api/api.admin.partners.$partnerId.logo-presign.tsx",
  ),
  route(
    "api/blog/image-presign",
    "features/workspace/my-blog/route/my-blog.image-presign.ts",
  ),
  route(
    "api/blog/autosave",
    "features/workspace/my-blog/route/my-blog.autosave.ts",
  ),
  route(
    "api/admin/partners/:partnerId/photo-presign",
    "routes/api/api.admin.partners.$partnerId.photo-presign.tsx",
  ),
  route(
    "api/my-tickets/event/:eventId",
    "features/my-tickets/route/my-tickets.event.ts",
  ),
  route("api/me", "routes/api/api.me.tsx"),
  route("api/locale", "routes/api/api.locale.ts"),
  route(
    "api/myspace/skills/search",
    "features/myspace/route/myspace.skills-search.ts",
  ),
  route("api/saved-events", "features/events/routes/saved-events.ts"),
  route("api/my-events/venues", "features/workspace/route/my-events.venues.ts"),
  route(
    "api/launchpad/batch-apply",
    "features/launchpad/route/launchpad.batch-apply.ts",
  ),
  route("api/launchpad/save", "features/launchpad/route/launchpad.save.ts"),
  route(
    "api/notifications",
    "features/notifications/route/notifications.feed.ts",
  ),
  route(
    "api/notifications/stream",
    "features/notifications/route/notifications.stream.ts",
  ),
  route(
    "api/notifications/read",
    "features/notifications/route/notifications.read.ts",
  ),
  route(
    "api/notifications/read/all",
    "features/notifications/route/notifications.read.all.ts",
  ),
  route(
    "api/admin/dashboard/active-users",
    "features/admin/dashboard/route/dashboard.active-users.ts",
  ),
  route(
    "api/admin/dashboard/new-registrations",
    "features/admin/dashboard/route/dashboard.new-registrations.ts",
  ),
  route(
    "api/admin/notifications",
    "features/admin/notifications/route/admin-notifications.feed.ts",
  ),
  route(
    "api/admin/notifications/stream",
    "features/admin/notifications/route/admin-notifications.stream.ts",
  ),
  route(
    "api/admin/notifications/read",
    "features/admin/notifications/route/admin-notifications.read.ts",
  ),
  route(
    "api/admin/notifications/read/all",
    "features/admin/notifications/route/admin-notifications.read.all.ts",
  ),
  route(
    "api/volunteer-candidate-note",
    "features/workspace/manage-volunteer/route/manage-volunteer.candidate-note.ts",
  ),
  route(
    "api/launchpad-candidate-note",
    "features/workspace/manage-launchpad/route/manage-launchpad.candidate-note.ts",
  ),

  route("robots.txt", "features/seo/route/robots.txt.ts"),
  route("sitemap.xml", "features/seo/route/sitemap.xml.ts"),
  route("sitemap-pages.xml", "features/seo/route/sitemap-pages.xml.ts"),
  route("sitemap-blog.xml", "features/seo/route/sitemap-blog.xml.ts"),
  route("sitemap-events.xml", "features/seo/route/sitemap-events.xml.ts"),
  route("sitemap-education.xml", "features/seo/route/sitemap-education.xml.ts"),
  route("sitemap-volunteer.xml", "features/seo/route/sitemap-volunteer.xml.ts"),
  route("sitemap-launchpad.xml", "features/seo/route/sitemap-launchpad.xml.ts"),
  route("sitemap-community.xml", "features/seo/route/sitemap-community.xml.ts"),

  route("*", "features/error/route/not-found.tsx"),
] satisfies RouteConfig;

/**
 * The same routes again in a language: same files, ids suffixed (".km") so
 * React Router can tell the two apart.
 */
function inLocale(
  entries: RouteConfigEntry[],
  locale: string,
): RouteConfigEntry[] {
  return entries.map((entry) => ({
    ...entry,
    id: `${entry.id ?? entry.file.replace(/\.[jt]sx?$/, "")}.${locale}`,
    children: entry.children && inLocale(entry.children, locale),
  }));
}

/** Pages, as opposed to admin, data endpoints, robots.txt and sitemaps. */
function isPage(entry: RouteConfigEntry) {
  return !entry.path || isLocalizablePath(`/${entry.path}`);
}

/** English at today's URLs; Khmer is every page again under /km. */
export default [
  ...routes,
  route(
    "km",
    "routes/locale-layout.tsx",
    inLocale(routes.filter(isPage), "km"),
  ),
] satisfies RouteConfig;
