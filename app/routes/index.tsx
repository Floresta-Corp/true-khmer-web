import type { Route } from "./+types/home";
import { useLoaderData } from "react-router";
import { Link } from "~/lib/i18n/navigation";
import { getUser } from "~/lib/server/session.server";
import { Button } from "~/components/ui/button";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "True Khmer" },
    { name: "description", content: "Welcome to True Khmer!" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getUser(request);
  return { user };
}

export default function IndexHome() {
  const { user } = useLoaderData<typeof loader>();

  return (
    <div className="min-h-screen bg-background">
      <main className="flex flex-col items-center justify-center px-4 py-24 sm:py-32">
        <h1 className="mb-4 text-5xl font-bold tracking-tight text-foreground">
          True Khmer
        </h1>
        <p className="mb-10 max-w-md text-center text-lg text-muted-foreground">
          A full-stack app built with React Router v7, cookie sessions &amp;
          shadcn/ui.
        </p>

        {user ? (
          <div className="flex flex-col items-center gap-4">
            <p className="text-muted-foreground">
              Logged in as{" "}
              <strong className="text-foreground">{user.email}</strong>
            </p>
            <Button size="lg" asChild>
              <Link to="/dashboard">Go to Dashboard</Link>
            </Button>
          </div>
        ) : (
          <div className="flex gap-3">
            <Button size="lg" asChild>
              <Link to="/login">Login</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/register">Register</Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
