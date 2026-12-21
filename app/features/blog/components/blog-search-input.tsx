import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

type BlogSearchInputProps = {
  defaultSearch: string;
  /** Builds the list URL for a search term, keeping the active filters. */
  buildHref: (search: string) => string;
};

/** Compact search pill for the Khmer Voices filter row. Submits on Enter. */
export function BlogSearchInput({
  defaultSearch,
  buildHref,
}: BlogSearchInputProps) {
  const [value, setValue] = useState(defaultSearch);
  const navigate = useNavigate();

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        navigate(buildHref(value.trim()), { preventScrollReset: true });
      }}
      className="flex min-w-0 flex-1 items-center rounded-full border border-[#E5E7EB] bg-white py-1 pr-1.5 pl-4 transition-colors focus-within:border-[#174FB4]/50 lg:w-60 lg:flex-none"
    >
      <Search className="size-4 shrink-0 text-[#9A9AB0]" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search articles..."
        aria-label="Search articles"
        className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-[#333333] outline-none placeholder:text-[#9A9AB0]"
      />
    </form>
  );
}
