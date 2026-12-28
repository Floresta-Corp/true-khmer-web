import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { FEATURE_LABELS, type FeatureKey } from "~/lib/features";
import { cn } from "~/lib/utils";
import type { featureFlagsLoader } from "../../services/feature-flags.loader";
import type { FeatureFlagsActionData } from "../../services/feature-flags.action";

const FEATURE_DESCRIPTIONS: Record<FeatureKey, string> = {
  forum: "Questions, answers and My Discussions.",
  volunteer: "Volunteer opportunities, applications and My Volunteer.",
  khmer_voices: "Khmer Voices posts, the editor and My Voices.",
  events: "Event pages, My Events and My Tickets.",
  launchpad: "Launchpad projects, applications and My Launchpad.",
  education: "Courses, My Classes and Course Listing.",
  points:
    "Points, tiers, rank and the leaderboard. Members keep earning points while this is off; they just can't see them.",
};

function formatChangedAt(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function FeatureSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
        checked ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700",
      )}
    >
      <span
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-5.5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export default function FeatureFlagsPage() {
  const { flags } = useLoaderData<typeof featureFlagsLoader>();
  const fetcher = useFetcher<FeatureFlagsActionData>();
  const [confirmOff, setConfirmOff] = useState<FeatureKey | null>(null);
  const handled = useRef<unknown>(null);

  const pendingKey = fetcher.formData?.get("key") as FeatureKey | undefined;
  const pendingEnabled = fetcher.formData?.get("enabled") === "true";

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (handled.current === fetcher.data) return;
    handled.current = fetcher.data;

    if (fetcher.data.ok) {
      const label = FEATURE_LABELS[fetcher.data.key];
      toast.success(
        fetcher.data.enabled
          ? `${label} is now on for everyone.`
          : `${label} is now hidden from members.`,
      );
    } else {
      toast.error(fetcher.data.error);
    }
  }, [fetcher.state, fetcher.data]);

  function submit(key: FeatureKey, enabled: boolean) {
    fetcher.submit({ key, enabled: String(enabled) }, { method: "post" });
  }

  return (
    <main className="min-h-full bg-[#f8fafc] px-4 py-6 sm:px-6 lg:px-10 lg:py-8 dark:bg-slate-950">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          Feature Switches
        </h1>
        <p className="mt-1 max-w-2xl text-sm font-medium text-slate-500 dark:text-slate-400">
          Turn whole areas of True Khmer on or off for members, on the website
          and the mobile app. A switched-off area disappears from menus and its
          pages answer &ldquo;not found&rdquo;. Admin pages stay available so
          content can be prepared before launch. Changes reach everyone within
          about a minute.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {flags.map((flag) => {
            const label = FEATURE_LABELS[flag.key];
            const isPending = pendingKey === flag.key;
            // Show the requested state while the change is saving.
            const enabled = isPending ? pendingEnabled : flag.enabled;

            return (
              <li
                key={flag.key}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {label}
                    </h2>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        enabled
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
                      )}
                    >
                      {enabled ? "On" : "Off"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    {FEATURE_DESCRIPTIONS[flag.key]}
                  </p>
                  {flag.updatedAt ? (
                    <p className="mt-1 text-xs text-slate-400">
                      Changed {formatChangedAt(flag.updatedAt)}
                      {flag.updatedBy ? ` by ${flag.updatedBy.name}` : ""}
                    </p>
                  ) : null}
                </div>

                <FeatureSwitch
                  checked={enabled}
                  disabled={fetcher.state !== "idle"}
                  label={`${label} ${enabled ? "on" : "off"}`}
                  onChange={(next) => {
                    // Switching an area off hides it from every member, so ask.
                    if (!next) setConfirmOff(flag.key);
                    else submit(flag.key, true);
                  }}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <Dialog
        open={confirmOff !== null}
        onOpenChange={(open) => !open && setConfirmOff(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Turn off {confirmOff ? FEATURE_LABELS[confirmOff] : ""}?
            </DialogTitle>
            <DialogDescription>
              Members will no longer see it in menus, and its pages will answer
              &ldquo;not found&rdquo; on the website and in the app. Nothing is
              deleted; turning it back on restores everything.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOff(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                if (confirmOff) submit(confirmOff, false);
                setConfirmOff(null);
              }}
            >
              Turn off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
