import { useState } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { toast } from "sonner";
import type { loader as appLayoutLoader } from "~/layout/app-layout";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { useFetcherOutcome } from "~/hooks/use-fetcher-outcome";
import { useUserDisplay } from "~/hooks/use-user-display";
import { cn } from "~/lib/utils";

interface BlogCommentComposerProps {
  fields: Record<string, string | undefined>;
  placeholder?: string;
  maxLength?: number;
  submitLabel?: string;
  onSuccess?: () => void;
}

export default function BlogCommentComposer({
  fields,
  placeholder = "Share your thoughts...",
  maxLength,
  submitLabel = "Comment",
  onSuccess,
}: BlogCommentComposerProps) {
  const fetcher = useFetcher();
  const appLayoutData =
    useRouteLoaderData<typeof appLayoutLoader>("layout/app-layout");
  const { displayName, initials, profileImage } = useUserDisplay(
    appLayoutData?.user,
  );
  const [body, setBody] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const isSubmitting = fetcher.state !== "idle";
  const isBodyEmpty = body.trim().length === 0;
  const showActions = isFocused || !isBodyEmpty;

  useFetcherOutcome(fetcher, {
    onSuccess: () => {
      setBody("");
      setIsFocused(false);
      onSuccess?.();
    },
    // The text stays in the box, so the reader can try again.
    onError: (message) =>
      toast.error(message ?? "Could not post your comment."),
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (isBodyEmpty) {
      event.preventDefault();
    }
  };

  return (
    <fetcher.Form
      method="post"
      className={cn(
        "flex w-full gap-3",
        showActions ? "items-start" : "items-center",
      )}
      onSubmit={handleSubmit}
    >
      {Object.entries(fields).map(([name, value]) =>
        value === undefined ? null : (
          <input key={name} type="hidden" name={name} value={value} />
        ),
      )}

      <Avatar className="size-10 shrink-0">
        <AvatarImage src={profileImage} alt={displayName} />
        <AvatarFallback className="bg-[#dfe3e6] text-xs font-semibold text-[#2c2f31]">
          {initials}
        </AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-1 flex-col items-end gap-2.5">
        <Textarea
          name="body"
          rows={1}
          placeholder={placeholder}
          aria-label={placeholder}
          disabled={isSubmitting}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onFocus={() => setIsFocused(true)}
          className={cn(
            "w-full rounded-lg border border-transparent bg-[#f4f6f9] px-4 text-sm text-[#2c2f31] shadow-none transition-all placeholder:text-[#8c93a3] focus-visible:border-[#0050d4]/40 focus-visible:bg-white focus-visible:ring-[#0050d4]/15",
            showActions
              ? "min-h-24 resize-y py-3 leading-5"
              : "h-12 min-h-12 resize-none overflow-hidden py-0 leading-12",
          )}
          maxLength={maxLength}
        />

        {showActions ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => {
                setBody("");
                setIsFocused(false);
              }}
              className="h-9 rounded-lg px-4 text-sm font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isBodyEmpty}
              className="h-9 rounded-lg bg-[#0050d4] px-5 text-sm font-medium text-white hover:bg-[#0045b8] disabled:opacity-60"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner className="size-3.5" />
                  Posting...
                </span>
              ) : (
                submitLabel
              )}
            </Button>
          </div>
        ) : null}
      </div>
    </fetcher.Form>
  );
}
