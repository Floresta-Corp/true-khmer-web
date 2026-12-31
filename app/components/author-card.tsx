import type { ReactNode } from "react";
import { Mail, PhoneCall, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { getInitials } from "~/routes/onboarding/domain/profile/profile-utils";
import { cn, resolveImageURL } from "~/lib/utils";
import ProfileLinkWrapper from "./profile-link-wrapper";

export interface AuthorCardProps {
  name: string;
  avatarKey: string | null;
  postedLabel: ReactNode;
  telegramUrl?: string;
  phoneUrl?: string;
  emailUrl?: string;
  authorId?: string | number;
  isAuthor?: boolean;
  variant?: "default" | "inline" | "about";
  bio?: string | null;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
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
  variant = "default",
  bio,
  actions,
  children,
  className,
}: AuthorCardProps) {
  const profileName = name;
  const profileImage = resolveImageURL(avatarKey);
  const FLOWER_FILLED = "/images/khmer-voices/flower-filled.webp";
  const renderName = () =>
    authorId ? (
      <ProfileLinkWrapper authorId={authorId} isAuthor={isAuthor}>
        {profileName}
      </ProfileLinkWrapper>
    ) : (
      profileName
    );
  if (variant === "inline") {
    return (
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-4 py-1",
          className,
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-10 shrink-0">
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
            <p className="truncate text-[15px] leading-tight font-semibold text-slate-900 dark:text-white">
              {renderName()}
            </p>
            <p className="mt-0.5 text-[13px] leading-tight text-slate-500 dark:text-slate-400">
              {postedLabel}
            </p>
          </div>
        </div>

        {actions ? (
          <div className="flex shrink-0 items-center gap-2 text-slate-500">
            {actions}
          </div>
        ) : null}
      </div>
    );
  }
  if (variant === "about") {
    return (
      <article
        className={cn(
          "relative isolate overflow-hidden rounded-3xl border border-[#dce6f7] bg-[#f4f7fc] p-6 dark:border-white/10 dark:bg-slate-900/60",
          className,
        )}
      >
        <img
          src={FLOWER_FILLED}
          alt=""
          aria-hidden
          className="kv-pop pointer-events-none absolute -top-5 -right-5 z-0 w-28 rotate-18"
          style={{ "--o": 0.15, animationDelay: "0.3s" } as React.CSSProperties}
        />

        <div className="relative z-10">
          <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
            About the author
          </h2>

          <div className="flex items-center gap-3.5">
            <Avatar className="size-14 shrink-0">
              {profileImage && (
                <AvatarImage
                  src={profileImage}
                  alt={profileName}
                  className="object-cover"
                />
              )}
              <AvatarFallback className="bg-[#dfe3e6] text-base font-semibold text-[#2c2f31]">
                {getInitials(profileName ?? "") || "?"}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="truncate text-base font-bold text-slate-900 dark:text-white">
                {renderName()}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {postedLabel}
              </p>
            </div>
          </div>

          {bio ? (
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {bio}
            </p>
          ) : null}

          {children ? <div className="mt-6">{children}</div> : null}
        </div>
      </article>
    );
  }
  return (
    <article
      className={cn(
        "min-h-26.5 rounded-[14px] border border-[#e1e7ef] bg-[#F9FAFB] p-4",
        className,
      )}
    >
      <div className="flex items-center gap-5">
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-sm font-medium text-gray-700">Posted By</p>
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
                {renderName()}
              </p>
              <span className="block text-[12px] leading-3.75 font-medium wrap-break-word text-slate-700">
                {postedLabel}
              </span>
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
