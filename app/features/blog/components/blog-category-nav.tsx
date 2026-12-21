import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "~/lib/utils";

type BlogCategory = {
  id: string;
  name: string;
  slug: string;
};

type BlogCategoryNavProps = {
  categories: BlogCategory[];
  activeCategory: BlogCategory | null;
  buildHref: (slug?: string) => string;
};

const PILL_BASE =
  "inline-flex shrink-0 items-center rounded-full border px-5 py-2.5 text-sm leading-5 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#174FB4] focus-visible:ring-offset-2 focus-visible:outline-none";
const PILL_ACTIVE = "border-[#174FB4] bg-[#174FB4] text-white";
const PILL_IDLE =
  "border-[#E5E7EB] bg-white text-[#333333] hover:border-[#174FB4]/40 hover:text-[#174FB4]";

const ARROW_BUTTON =
  "pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#1A1A2E] shadow-[0_2px_8px_rgba(26,26,46,0.12)] transition-colors hover:text-[#174FB4]";

export function BlogCategoryNav({
  categories,
  activeCategory,
  buildHref,
}: BlogCategoryNavProps) {
  const scrollerRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth - 1;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft < maxScrollLeft);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    syncScrollState();
    el.addEventListener("scroll", syncScrollState, { passive: true });
    const observer = new ResizeObserver(syncScrollState);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => {
      el.removeEventListener("scroll", syncScrollState);
      observer.disconnect();
    };
  }, [syncScrollState, categories]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !activeCategory) return;
    const pill = el.querySelector(`[data-category-id="${activeCategory.id}"]`);
    pill?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [activeCategory]);

  function scrollByStep(direction: 1 | -1) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <div className="relative min-w-0 flex-1">
      <nav
        ref={scrollerRef}
        className="flex touch-pan-x gap-3 overflow-x-auto overscroll-x-contain px-0.5 py-1 whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Blog categories"
      >
        <Link
          to={buildHref()}
          preventScrollReset
          aria-current={activeCategory ? undefined : "page"}
          className={cn(PILL_BASE, activeCategory ? PILL_IDLE : PILL_ACTIVE)}
        >
          All
        </Link>
        {categories.map((category) => {
          const isActive = activeCategory?.id === category.id;
          return (
            <Link
              key={category.id}
              to={buildHref(category.slug)}
              preventScrollReset
              data-category-id={category.id}
              aria-current={isActive ? "page" : undefined}
              className={cn(PILL_BASE, isActive ? PILL_ACTIVE : PILL_IDLE)}
            >
              {category.name}
            </Link>
          );
        })}
      </nav>

      {/* Arrows sit over a white fade at each end that still has pills. */}
      {canScrollLeft ? (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex w-20 items-center bg-linear-to-r from-white from-45% to-white/0">
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            aria-label="Scroll categories left"
            className={ARROW_BUTTON}
          >
            <ChevronLeft className="size-4" strokeWidth={2.4} />
          </button>
        </div>
      ) : null}
      {canScrollRight ? (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex w-20 items-center justify-end bg-linear-to-l from-white from-45% to-white/0">
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            aria-label="Scroll categories right"
            className={ARROW_BUTTON}
          >
            <ChevronRight className="size-4" strokeWidth={2.4} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
