import { Calendar, Clock, MapPin, MessageSquare } from "lucide-react";
import { Link } from "react-router";
import { AuthorAvatar } from "~/components/author-avatar";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { stripHtml } from "~/lib/seo/text";
import { formatDate } from "~/lib/time";
import { cn, resolveImageURL } from "~/lib/utils";
import type {
  PublicBlogPostListingItemResponse,
  QuestionResponse,
  VolunteerOpportunityListItemResponse,
} from "~/types/api-client";

/** Card shell for every result: lifts and tints on hover. */
const CARD_FRAME =
  "group overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-white transition-[translate,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(.4,0,.2,1)] hover:-translate-y-1.5 hover:border-[#C9DBFF] hover:bg-[#F4F8FF] hover:shadow-[0_14px_28px_rgba(14,38,82,0.10)] focus-visible:ring-2 focus-visible:ring-[#174FB4] focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:translate-y-0 motion-reduce:transition-none";

const LABEL =
  "mb-2 text-xs font-semibold tracking-[0.06em] text-[#174FB4] uppercase";
const TITLE =
  "mb-2.5 line-clamp-2 text-lg leading-[1.35] font-bold text-[#1A1A2E]";
const EXCERPT = "mb-4 line-clamp-2 text-sm leading-[1.55] text-[#9A9AB0]";
const META = "mt-auto flex items-center gap-3 pt-1 text-xs text-[#9A9AB0]";
const DIVIDER = "h-4 w-px shrink-0 bg-[#E5E7EB]";

const VOLUNTEER_FALLBACK_IMAGE = "/images/volunteer-placeholder.svg";
const STORY_FALLBACK_IMAGE = "/images/hero-background-image.webp";

export function ForumResultCard({ question }: { question: QuestionResponse }) {
  const excerpt = stripHtml(question.body);
  const answers = question.answerCount;

  return (
    <Link
      to={`/forum/detail/${question.id}`}
      className={cn(CARD_FRAME, "flex h-full flex-col px-5.5 pt-5.5 pb-5")}
    >
      <p className={LABEL}>{question.category.name}</p>
      <h3 className={TITLE}>{question.title}</h3>
      {excerpt ? <p className={EXCERPT}>{excerpt}</p> : null}
      <div className={META}>
        <span className="flex min-w-0 items-center gap-2">
          <AuthorAvatar
            name={question.author.name}
            avatarKey={question.author.avatarKey}
            className="size-5.5 bg-[#F5F6F8] text-[10px]"
          />
          <span className="truncate">{question.author.name}</span>
        </span>
        <span aria-hidden className={DIVIDER} />
        <span className="inline-flex shrink-0 items-center gap-1.5">
          <MessageSquare className="size-3.75" strokeWidth={1.8} aria-hidden />
          {answers} {answers === 1 ? "answer" : "answers"}
        </span>
        <span aria-hidden className={DIVIDER} />
        <span className="shrink-0">{formatDate(question.createdAt)}</span>
      </div>
    </Link>
  );
}

export function VolunteerResultCard({
  opportunity,
}: {
  opportunity: VolunteerOpportunityListItemResponse;
}) {
  return (
    <Link
      to={`/volunteer/detail/${opportunity.id}`}
      className={cn(CARD_FRAME, "flex h-full flex-col")}
    >
      <div className="relative h-40 shrink-0 overflow-hidden bg-[#F5F6F8]">
        <img
          src={resolveImageURL(
            opportunity.coverImageKey,
            VOLUNTEER_FALLBACK_IMAGE,
          )}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col px-5.5 pt-5 pb-5">
        <p className={LABEL}>{opportunity.category.name}</p>
        <h3 className={TITLE}>{opportunity.title}</h3>
        {opportunity.overview ? (
          <p className={EXCERPT}>{stripHtml(opportunity.overview)}</p>
        ) : null}
        <div className={META}>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin
              className="size-3.75 shrink-0"
              strokeWidth={1.8}
              aria-hidden
            />
            <span className="truncate">{opportunity.location.name}</span>
          </span>
          {opportunity.commitmentLabel ? (
            <>
              <span aria-hidden className={DIVIDER} />
              <span className="inline-flex shrink-0 items-center gap-1.5">
                <Clock className="size-3.75" strokeWidth={1.8} aria-hidden />
                {opportunity.commitmentLabel}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function KhmerVoicesResultCard({
  post,
}: {
  post: PublicBlogPostListingItemResponse;
}) {
  const author = resolveBlogAuthor(post);

  return (
    <Link
      to={`/khmer-voices/${post.slug}`}
      className={cn(CARD_FRAME, "flex h-full flex-col")}
    >
      <div className="relative h-40 shrink-0 overflow-hidden bg-[#F5F6F8]">
        <img
          src={post.coverImageUrl || STORY_FALLBACK_IMAGE}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col px-5.5 pt-5 pb-5">
        {post.categoryName ? (
          <p className={LABEL}>{post.categoryName}</p>
        ) : null}
        <h3 className={TITLE}>{post.title}</h3>
        {post.previewText ? (
          <p className={EXCERPT}>{post.previewText}</p>
        ) : null}
        <div className={META}>
          <span className="inline-flex shrink-0 items-center gap-1.5">
            <Calendar className="size-3.75" strokeWidth={1.8} aria-hidden />
            {formatDate(post.publishedAt || post.createdAt)}
          </span>
          <span aria-hidden className={DIVIDER} />
          <span className="flex min-w-0 items-center gap-2">
            <AuthorAvatar
              name={author.name}
              avatarKey={author.avatarKey}
              className="size-5.5 bg-[#F5F6F8] text-[10px]"
            />
            <span className="truncate">{author.name}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
