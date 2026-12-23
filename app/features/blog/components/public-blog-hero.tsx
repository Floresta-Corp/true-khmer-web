import { ArrowRight, PenLine } from "lucide-react";
import { Link } from "react-router";

const HERO_IMAGE = "/images/khmer-voices/hero-friends.webp";
const FLOWER = "/images/khmer-voices/flower.webp";
const FLOWER_FILLED = "/images/khmer-voices/flower-filled.webp";

// The editor's loader guards auth and bounces guests through login.
const WRITE_ARTICLE_PATH = "/workspace/khmer-voices/new";

/** "community" with a hand-drawn underline a pen traces on load. */
function UnderlinedWord({ children }: { children: string }) {
  return (
    <span className="relative inline-block font-bold">
      {children}
      <svg
        viewBox="0 0 200 10"
        preserveAspectRatio="none"
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        aria-hidden
        className="absolute -bottom-2 left-0 h-2.5 w-full overflow-visible stroke-[#174FB4] opacity-60"
      >
        <path className="kv-draw" pathLength={1} d="M3 6 C50 1 120 2 197 5" />
      </svg>
      <span className="kv-pen-wrap" aria-hidden>
        <svg
          viewBox="0 0 28 28"
          width={30}
          height={30}
          fill="#fff"
          strokeWidth={1.8}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="block -translate-x-0.5 -translate-y-6.5 overflow-visible stroke-[#174FB4]"
        >
          <path d="M2 26 L6 17 L19 4 L24 9 L11 22 Z" />
          <path d="M6 17 L11 22 M2 26 L6 22" />
        </svg>
      </span>
    </span>
  );
}

export function PublicBlogHero({
  onReadStories,
}: {
  /** Clears the filters and scrolls to "All stories". */
  onReadStories: () => void;
}) {
  return (
    <section className="relative w-full overflow-hidden bg-white">
      <div className="site-container flex flex-col items-center gap-4 pt-10 pb-6 lg:min-h-115 lg:flex-row lg:justify-between lg:gap-8 lg:pt-12 lg:pb-10">
        <div className="relative z-10 w-full min-w-0 lg:flex-1">
          <div className="max-w-130">
            <p
              className="kv-rise mb-3.5 text-[13px] font-bold tracking-[0.05em] text-[#174FB4] uppercase"
              style={{ animationDelay: "0.1s" }}
            >
              Khmer Voices
            </p>

            <h1
              className="kv-rise mb-4 text-[32px] leading-[1.15] font-normal text-[#1A1A2E] sm:text-[40px] lg:text-[44px]"
              style={{ animationDelay: "0.25s" }}
            >
              Discover the voices
              <br />
              of our <UnderlinedWord>community</UnderlinedWord>
            </h1>

            <p
              className="kv-rise mb-6.5 max-w-110 text-sm leading-[1.6] text-[#9A9AB0]"
              style={{ animationDelay: "0.4s" }}
            >
              Read real stories, ideas and experiences from people across
              Cambodia.
            </p>

            <div
              className="kv-rise flex flex-wrap gap-3.5"
              style={{ animationDelay: "0.55s" }}
            >
              <Link
                to={WRITE_ARTICLE_PATH}
                className="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-[#174FB4] px-6.5 py-2.75 text-sm font-semibold text-[#174FB4] transition duration-200 hover:-translate-y-0.5 hover:bg-[#F4F8FF] motion-reduce:transform-none"
              >
                <PenLine className="size-4.5" aria-hidden />
                Share your story
              </Link>
              <button
                type="button"
                onClick={onReadStories}
                className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#174FB4] bg-[#174FB4] px-6.5 py-3 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(28,93,212,0.25)] hover:brightness-[0.92] motion-reduce:transform-none"
              >
                Read our stories
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <div className="relative w-full max-w-105 shrink-0 lg:w-[min(780px,57%)] lg:max-w-none">
          <img
            src={FLOWER_FILLED}
            alt=""
            aria-hidden
            className="kv-pop pointer-events-none absolute -bottom-[6%] -left-[6%] w-[20%] -rotate-12"
            style={
              { "--o": 0.13, animationDelay: "0.2s" } as React.CSSProperties
            }
          />
          <img
            src={FLOWER_FILLED}
            alt=""
            aria-hidden
            className="kv-pop pointer-events-none absolute top-[2%] -right-[2%] w-[13%] rotate-16"
            style={
              { "--o": 0.12, animationDelay: "0.3s" } as React.CSSProperties
            }
          />
          <img
            src={HERO_IMAGE}
            alt="Friends chatting by the water with Angkor Wat in the background"
            width={1560}
            height={780}
            fetchPriority="high"
            className="kv-pop kv-float relative block h-auto w-full"
            style={{ animationDelay: "0.15s, 1s" }}
          />
          <img
            src={FLOWER}
            alt=""
            aria-hidden
            className="kv-pop kv-float pointer-events-none absolute top-[12%] left-[23.5%] w-[9%] -rotate-12"
            style={
              {
                "--o": 0.9,
                animationDelay: "0.9s, 1.6s",
              } as React.CSSProperties
            }
          />
          <img
            src={FLOWER}
            alt=""
            aria-hidden
            className="kv-pop kv-float pointer-events-none absolute top-[70%] left-[59%] w-[9%] rotate-10"
            style={
              { "--o": 0.9, animationDelay: "1.1s, 2s" } as React.CSSProperties
            }
          />
        </div>
      </div>
    </section>
  );
}
