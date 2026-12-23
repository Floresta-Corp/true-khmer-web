import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";

export type BlogSort = "newest" | "oldest";

const SORT_OPTIONS: { value: BlogSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

export function BlogSortMenu({
  sort,
  onChange,
}: {
  sort: BlogSort;
  onChange: (sort: BlogSort) => void;
}) {
  const current = SORT_OPTIONS.find((option) => option.value === sort);

  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="text-xs font-semibold tracking-[0.06em] text-[#9A9AB0]">
        SORT
      </span>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={`Sort stories: ${current?.label}`}
          className="inline-flex cursor-pointer items-center gap-1 rounded-sm py-1 text-xs font-bold text-[#174FB4] focus-visible:ring-2 focus-visible:ring-[#174FB4] focus-visible:outline-none"
        >
          {current?.label}
          <ChevronDown className="size-3" strokeWidth={2.4} aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="min-w-37.5 rounded-xl border-[#E5E7EB] p-1.5 shadow-[0_8px_24px_rgba(26,26,46,0.12)]"
        >
          {SORT_OPTIONS.map((option) => {
            const isActive = option.value === sort;
            return (
              <DropdownMenuItem
                key={option.value}
                onSelect={() => onChange(option.value)}
                className={cn(
                  "cursor-pointer justify-between gap-4 rounded-lg px-3 py-2.5 text-sm",
                  isActive
                    ? "font-bold text-[#174FB4] focus:text-[#174FB4]"
                    : "font-medium text-[#333333]",
                )}
              >
                {option.label}
                <Check
                  aria-hidden
                  strokeWidth={3}
                  className={cn(
                    "size-3.5 text-[#174FB4]",
                    !isActive && "invisible",
                  )}
                />
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
