import { Mail, PhoneCall, Send } from "lucide-react";
import { Link } from "react-router";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { getInitials } from "~/routes/onboarding/domain/profile/profile-utils";
import { resolveImageURL } from "~/lib/utils";
import ProfileLinkWrapper from "./profile-link-wrapper";

export interface AuthorCardProps {
  name: string;
  avatarKey: string | null;
  postedLabel: string;
  telegramUrl?: string;
  phoneUrl?: string;
  emailUrl?: string;
  authorId?: string | number;
  isAuthor?: boolean;
}

export default function AuthorCard({
  name,
  avatarKey,
  postedLabel,
  telegramUrl,
  phoneUrl,
  emailUrl,
  authorId,
  isAuthor,
}: AuthorCardProps) {
  const profileName = name;
  const profileImage = resolveImageURL(avatarKey);

  return (
    <article className="min-h-26.5 rounded-[14px] border border-[`#e1e7ef`] bg-[`#F9FAFB`] p-4">
      <div className="flex items-center gap-5">
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-sm font-medium text-gray-700">Posted By</p>
          <div className="">
            <div className="flex h-full items-center gap-3">
              <Avatar className="size-10">
                {profileImage && (
                  <AvatarImage
                    src={profileImage}
                    alt={profileName}
                    className="object-cover"
                  />
                )}
                <AvatarFallback className="bg-[#dfe3e6] text-sm font-semibold text-[#2c2f31]">
                  {getInitials(profileName ?? "") || "?"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-[16px] leading-4 font-semibold wrap-break-word">
                  {authorId ? (
                    <ProfileLinkWrapper authorId={authorId} isAuthor={isAuthor}>
                      {profileName}
                    </ProfileLinkWrapper>
                  ) : (
                    profileName
                  )}
                </p>
                <span className="block text-[12px] leading-3.75 font-medium wrap-break-word text-slate-700">
                  {postedLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {telegramUrl ? (
            <Button
              asChild
              variant="outline"
              className="size-10 rounded-xl border-[#e1e7ef] bg-white p-0 text-[#0a0a0a] hover:bg-[#f8fafc]"
            >
              <a href={telegramUrl} target="_blank" rel="noopener noreferrer">
                <Send className="size-4" />
                <span className="sr-only">Telegram</span>
              </a>
            </Button>
          ) : null}

          {phoneUrl ? (
            <Button
              asChild
              variant="outline"
              className="size-10 rounded-xl border-[#e1e7ef] bg-white p-0 text-[#0a0a0a] hover:bg-[#f8fafc]"
            >
              <a href={phoneUrl}>
                <PhoneCall className="size-4" />
                <span className="sr-only">Phone</span>
              </a>
            </Button>
          ) : null}

          {emailUrl ? (
            <Button
              asChild
              variant="outline"
              className="size-10 rounded-xl border-[#e1e7ef] bg-white p-0 text-[#0a0a0a] hover:bg-[#f8fafc]"
            >
              <a href={emailUrl}>
                <Mail className="size-4" />
                <span className="sr-only">Email</span>
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
