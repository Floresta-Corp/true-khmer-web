import { useEffect, useRef } from "react";
import { cn } from "~/lib/utils";
import type { CategoriesPicker } from "~/features/forum/types";

interface MobileCategoryChipsProps {
  categories: CategoriesPicker[];
  selectedCategory: CategoriesPicker;
  onCategorySelect: (category: CategoriesPicker) => void;
  className?: string;
}

/**
 * The category filter for screens without the sidebar: one scrolling row of
 * chips, driving the same selection as the sidebar's category card.
 */
export default function MobileCategoryChips({
  categories,
  selectedCategory,
  onCategorySelect,
  className,
}: MobileCategoryChipsProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  // Keep the selected chip in view, e.g. after picking a category from a
  // post. Scrolls only the row, never the page.
  useEffect(() => {
    const row = rowRef.current;
    const chip = selectedRef.current;
    if (!row || !chip) return;
    const chipStart = chip.offsetLeft - row.offsetLeft;
    const chipEnd = chipStart + chip.offsetWidth;
    if (
      chipStart < row.scrollLeft ||
      chipEnd > row.scrollLeft + row.clientWidth
    ) {
      row.scrollLeft = chipStart - 16;
    }
  }, [selectedCategory.id]);

  if (categories.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Categories" className={className}>
      <div
        ref={rowRef}
        className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 md:-mx-8 md:px-8"
      >
        {categories.map((category) => {
          const isSelected = selectedCategory.id === category.id;
          return (
            <button
              key={category.id}
              ref={isSelected ? selectedRef : undefined}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onCategorySelect(category)}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm",
                isSelected
                  ? "border-[#2f6fe4] bg-[#eaf2ff] text-[#2f6fe4]"
                  : "border-[#e2e8f0] bg-white text-[#48566a] hover:bg-[#f1f5f9]",
              )}
            >
              {category.name}
              <span
                className={cn(
                  "text-[11px] font-semibold",
                  isSelected ? "text-[#2f6fe4]" : "text-[#9eacc0]",
                )}
              >
                {category.count ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
