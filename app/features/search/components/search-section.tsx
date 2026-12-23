import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

/** One area's results: heading with its total, then the top matches. */
export function SearchSection({
  id,
  title,
  icon,
  total,
  seeAllHref,
  emptyText,
  children,
}: {
  id: string;
  title: string;
  icon: string;
  total: number;
  seeAllHref: string;
  emptyText: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2
          id={id}
          className="flex items-center gap-3 text-xl font-bold text-[#1A1A2E] sm:text-2xl"
        >
          <img
            src={icon}
            alt=""
            aria-hidden
            className="size-9 object-contain"
          />
          {title}
          <span className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-xs font-semibold text-[#174FB4]">
            {total}
          </span>
        </h2>
        {total > 0 ? (
          <Link
            to={seeAllHref}
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#1A1A2E] transition-[color,gap] duration-200 hover:gap-3 hover:text-[#174FB4]"
          >
            See all
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : null}
      </div>

      {total > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {children}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-[#E5E7EB] px-5 py-6 text-sm text-[#9A9AB0]">
          {emptyText}
        </p>
      )}
    </section>
  );
}
