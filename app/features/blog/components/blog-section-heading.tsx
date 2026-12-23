import { cn } from "~/lib/utils";

/** Section title with the soft gradient rule beneath it. */
export function BlogSectionHeading({
  children,
  id,
  className,
}: {
  children: string;
  id?: string;
  className?: string;
}) {
  return (
    <div id={id} className={className}>
      <h2 className="text-[28px] leading-[1.15] font-extrabold text-[#1A1A2E] sm:text-4xl">
        {children}
      </h2>
      <div
        aria-hidden
        className={cn(
          "mt-2.5 h-1 w-50 rounded-[50%] opacity-50",
          "bg-linear-to-r from-transparent via-[#174FB4] to-transparent",
        )}
      />
    </div>
  );
}
