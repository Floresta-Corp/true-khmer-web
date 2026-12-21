import { useLoaderData, useNavigation } from "react-router";
import type { SiteSearchResponse } from "~/api/search/search.server";
import type { searchLoader } from "../services/search.loader";
import { SearchForm } from "./search-form";
import {
  ForumResultCard,
  KhmerVoicesResultCard,
  VolunteerResultCard,
} from "./search-result-cards";
import { SearchSection } from "./search-section";

const SECTION_NAMES = {
  forum: "Forum",
  volunteer: "Volunteer",
  khmerVoices: "Khmer Voices",
} as const;

function withSearch(path: string, q: string) {
  return `${path}?${new URLSearchParams({ search: q })}`;
}

function formatList(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function Summary({ results }: { results: SiteSearchResponse }) {
  const available = (
    Object.keys(SECTION_NAMES) as (keyof typeof SECTION_NAMES)[]
  ).filter((key) => results[key].available);

  if (available.length === 0) {
    return <>Search is unavailable right now. Please try again shortly.</>;
  }

  const total = available.reduce((sum, key) => sum + results[key].total, 0);
  const where = formatList(available.map((key) => SECTION_NAMES[key]));
  return (
    <>
      {total} {total === 1 ? "result" : "results"} across {where}
    </>
  );
}

function Results({ q, results }: { q: string; results: SiteSearchResponse }) {
  const { forum, volunteer, khmerVoices } = results;

  return (
    <div className="space-y-14">
      {forum.available ? (
        <SearchSection
          id="search-forum"
          title="Forum"
          icon="/home-explore-forum.png"
          total={forum.total}
          seeAllHref={withSearch("/forum/search", q)}
          emptyText={`No forum questions match “${q}”.`}
        >
          {forum.items.map((question) => (
            <ForumResultCard key={question.id} question={question} />
          ))}
        </SearchSection>
      ) : null}

      {volunteer.available ? (
        <SearchSection
          id="search-volunteer"
          title="Volunteer"
          icon="/home-explore-volunteer.png"
          total={volunteer.total}
          seeAllHref={withSearch("/volunteer/all", q)}
          emptyText={`No volunteer opportunities match “${q}”.`}
        >
          {volunteer.items.map((opportunity) => (
            <VolunteerResultCard
              key={opportunity.id}
              opportunity={opportunity}
            />
          ))}
        </SearchSection>
      ) : null}

      {khmerVoices.available ? (
        <SearchSection
          id="search-khmer-voices"
          title="Khmer Voices"
          icon="/home-explore-blog.png"
          total={khmerVoices.total}
          seeAllHref={withSearch("/khmer-voices", q)}
          emptyText={`No stories match “${q}”.`}
        >
          {khmerVoices.items.map((post) => (
            <KhmerVoicesResultCard key={post.id} post={post} />
          ))}
        </SearchSection>
      ) : null}
    </div>
  );
}

export function SearchResultsPage() {
  const { q, results } = useLoaderData<typeof searchLoader>();
  const navigation = useNavigation();
  const isSearching =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/search";

  return (
    <main className="bg-white pb-20">
      <section className="border-b border-[#E5E7EB] bg-[#F7FAFF]">
        <div className="site-container py-10 sm:py-12">
          <p className="mb-3 text-[13px] font-bold tracking-[0.05em] text-[#174FB4] uppercase">
            Search
          </p>
          <h1 className="mb-3 text-[28px] leading-[1.15] font-extrabold break-words text-[#1A1A2E] sm:text-4xl">
            {q ? `Results for “${q}”` : "Search True Khmer"}
          </h1>
          <p className="mb-6 text-sm text-[#9A9AB0]" aria-live="polite">
            {results ? (
              <Summary results={results} />
            ) : (
              "Find questions, volunteer opportunities and stories in one place."
            )}
          </p>
          <SearchForm defaultValue={q} autoFocus={!q} />
        </div>
      </section>

      <div
        className="site-container pt-10 transition-opacity duration-200 data-[busy=true]:opacity-50"
        data-busy={isSearching}
        aria-busy={isSearching}
      >
        {results ? <Results q={q} results={results} /> : null}
      </div>
    </main>
  );
}
