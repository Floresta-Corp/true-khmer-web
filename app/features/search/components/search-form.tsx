import { Search } from "lucide-react";
import { Form } from "react-router";
import { cn } from "~/lib/utils";
import { useSiteSearchSubmit } from "../hooks/use-site-search-submit";

/** GET form to /search, so the query is in the URL and Back works. */
export function SearchForm({
  defaultValue = "",
  placeholder = "Search Forum, Volunteer and Khmer Voices",
  autoFocus = false,
  className,
}: {
  defaultValue?: string;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}) {
  const handleSubmit = useSiteSearchSubmit();

  return (
    <Form
      method="get"
      action="/search"
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        "relative flex w-full max-w-xl items-center rounded-full bg-white p-1.5 shadow-lg ring-1 shadow-slate-200/70 ring-slate-200/80 focus-within:ring-2 focus-within:ring-[#174FB4]",
        className,
      )}
    >
      <Search className="ml-3.5 size-5 shrink-0 text-slate-400" aria-hidden />
      <input
        // Keyed by the caller's value so it resets when the URL's query changes.
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label="Search"
        maxLength={300}
        autoFocus={autoFocus}
        className="w-full min-w-0 bg-transparent px-3 py-1.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Search"
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#174FB4] text-white transition hover:brightness-110 active:scale-95"
      >
        <Search className="size-4" aria-hidden />
      </button>
    </Form>
  );
}
