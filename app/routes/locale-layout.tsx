import { Outlet } from "react-router";

/** Parent of the /km pages: the language comes from the URL, so it only nests them. */
export default function LocaleLayout() {
  return <Outlet />;
}
