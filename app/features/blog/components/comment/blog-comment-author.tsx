import ProfileLinkWrapper from "~/components/profile-link-wrapper";
import { formatDate } from "~/lib/time";
import type { RepliedBlogCommentResponse } from "~/types/api-client";
import BlogCommentAvatar from "./blog-comment-avatar";

interface BlogCommentAuthorProps {
  comment: RepliedBlogCommentResponse;
  isOwner: boolean;
  isReply?: boolean;
}

export default function BlogCommentAuthor({
  comment,
  isOwner,
  isReply = false,
}: BlogCommentAuthorProps) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <BlogCommentAvatar
        name={comment.author.name}
        avatarKey={comment.author.avatarKey}
        className={isReply ? "h-8 w-8" : undefined}
      />
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <ProfileLinkWrapper
          authorId={comment.author.id}
          isAuthor={isOwner}
          className="truncate text-[13px] leading-5 font-bold text-[#2c2f31] no-underline! hover:text-blue-600! hover:underline!"
        >
          {comment.author.name}
        </ProfileLinkWrapper>
        <span className="text-[11px] leading-4 text-[#9aa4b5]">
          {formatDate(comment.createdAt)}
        </span>
      </div>
    </div>
  );
}
