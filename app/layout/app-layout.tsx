import { Outlet, data, useLoaderData } from "react-router";
import { useCurrentPath } from "~/lib/i18n/navigation";
import { Navbar } from "~/components/navbar";
import type { Route } from "./+types/app-layout";
import { getOptionalUser } from "~/lib/server/route-guards.server";
import { NotificationProvider } from "~/context/notification-context";
import ScrollToTopButton from "~/components/scroll-to-top-button";

export async function loader({ request }: Route.LoaderArgs) {
  const { user, setCookie } = await getOptionalUser(request);
  return data(
    { user: user },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : {},
  );
}

export default function AppLayout() {
  const { user } = useLoaderData<typeof loader>();
  const currentPath = useCurrentPath();

  return (
    <NotificationProvider enabled={!!user}>
      <Navbar user={user} loginRedirectTo={currentPath} />
      <Outlet />
      <ScrollToTopButton />
    </NotificationProvider>
  );
}
