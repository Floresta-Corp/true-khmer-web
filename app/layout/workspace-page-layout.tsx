import type React from "react";
import type { PropsWithChildren } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "~/lib/utils";

interface WorkSpacePageLayoutProps extends PropsWithChildren {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  /** Above the title, e.g. a back link on a detail page. */
  leading?: React.ReactNode;
  /** Beside the title, e.g. an "Unsaved changes" badge. */
  titleAdornment?: React.ReactNode;
  className?: string;
}

/**
 * The one page frame for every Workspace and My Space page: same width, same
 * side padding for title and content, same title size, and a single short
 * fade on arrival. Pages should not add their own entrance animations on top,
 * so switching pages never makes content slide around.
 */
export default function WorkSpacePageLayout({
  title,
  subtitle,
  action,
  leading,
  titleAdornment,
  className,
  children,
}: WorkSpacePageLayoutProps) {
  const prefersReducedMotion = useReducedMotion();
  return (
    // Fills the scroll area so a page can push a footer — the events
    // pagination, say — to the bottom instead of letting it ride up under a
    // short grid.
    <motion.div
      className={cn(
        "mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8",
        className,
      )}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <header className="shrink-0 pt-4 pb-6 sm:pt-8 md:pt-10">
        {leading ? <div className="mb-4">{leading}</div> : null}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight wrap-break-word text-gray-900 sm:text-4xl lg:text-5xl dark:text-white">
                {title}
              </h1>
              {titleAdornment}
            </div>
            {subtitle ? (
              <p className="max-w-2xl text-base text-gray-500 sm:text-lg dark:text-slate-400">
                {subtitle}
              </p>
            ) : null}
          </div>

          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </header>

      <div className="flex flex-1 flex-col pb-12">{children}</div>
    </motion.div>
  );
}
