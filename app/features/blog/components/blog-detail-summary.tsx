import { formatDate } from "~/lib/time";
import type { PublicBlogPostResponse } from "~/types/api-client";

interface BlogDetailSummaryProps {
  post: PublicBlogPostResponse;
  readMinutes: number;
  commentTotal: number;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-sm text-[#65758b]">{label}</dt>
      <dd className="text-right text-sm font-semibold text-[#030213] dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}

/** Sidebar facts about the story, laid out like the volunteer summary card. */
export default function BlogDetailSummary({
  post,
  readMinutes,
  commentTotal,
}: BlogDetailSummaryProps) {
  const publishedAt = post.publishedAt || post.createdAt;

  return (
    <aside className="h-fit rounded-[14px] border border-[#e1e7ef] bg-white p-8 dark:border-white/10 dark:bg-slate-900">
      <h2 className="text-lg font-semibold tracking-[-0.44px] text-[#030213] dark:text-slate-100">
        About this story
      </h2>

      <dl className="mt-6 flex flex-col gap-4">
        <SummaryRow label="Published" value={formatDate(publishedAt)} />
        <SummaryRow label="Reading time" value={`${readMinutes} min read`} />
        {post.categoryName ? (
          <SummaryRow label="Category" value={post.categoryName} />
        ) : null}
        <SummaryRow
          label="Comments"
          value={commentTotal.toLocaleString("en-US")}
        />
      </dl>

      {post.tags.length > 0 ? (
        <div className="mt-6 border-t border-[#e1e7ef] pt-6 dark:border-white/10">
          <h3 className="text-sm font-semibold text-[#030213] dark:text-slate-100">
            Tags
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-lg bg-[#eff6ff] px-2.5 py-1 text-xs font-medium text-[#2f6fe4] dark:bg-blue-500/15 dark:text-blue-300"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
