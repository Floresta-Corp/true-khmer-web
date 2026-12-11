import { useState } from "react";
import { AlertTriangle, Flag, X } from "lucide-react";
import { useFetcher } from "react-router";
import { Link, useLocation } from "~/lib/i18n/navigation";
import { toast } from "sonner";
import { useFetcherOutcome } from "~/hooks/use-fetcher-outcome";
import { AlertMessageDialog } from "~/features/forum/components/dialog/alert-message-dialog";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { REPORT_DESCRIPTION_MAX_LENGTH } from "~/features/forum/types";

export interface ReportReasonData {
  id: string;
  reason: string;
}

export enum ReportDialogType {
  QUESTION = "question",
  ANSWER = "answer",
}

interface ForumReportDialogProps {
  /** Title of the post/answer being reported — shown in the preview card */
  title?: string;
  isAuthenticated?: boolean;
  reportReasons: ReportReasonData[];
  type: ReportDialogType;
  id: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function ForumReportDialog({
  title,
  isAuthenticated = false,
  reportReasons,
  type,
  id,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: ForumReportDialogProps) {
  const location = useLocation();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;

  function setOpen(next: boolean) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fetcher = useFetcher();

  function reset() {
    setSelectedReason(null);
    setDetails("");
  }

  function handleCancel() {
    setOpen(false);
    reset();
  }

  useFetcherOutcome(fetcher, {
    onSuccess: (message) => {
      setOpen(false);
      reset();
      toast.success(message ?? "Report submitted successfully.");
    },
    onError: (message) => {
      setErrorMessage(message ?? "Failed to submit report.");
    },
  });

  const redirectTo = `${location.pathname}${location.search}`;
  const loginHref = `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
  const isSubmitting = fetcher.state === "submitting";

  if (!isAuthenticated) {
    if (trigger) {
      return <Link to={loginHref}>{trigger}</Link>;
    }

    return (
      <Link
        to={loginHref}
        className="h-[22.75px] w-[22.75px] cursor-pointer rounded-[3.5px] p-[5.25px] text-[#99a1af] transition-colors hover:bg-transparent hover:text-[#e7000b]"
      >
        <Flag className="h-3 w-3" />
        <span className="sr-only">Report</span>
      </Link>
    );
  }

  const isAnswer = type === ReportDialogType.ANSWER;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined ? (
        <DialogTrigger asChild>
          {trigger || (
            <Button
              variant="ghost"
              size="icon"
              className="h-[22.75px] w-[22.75px] cursor-pointer rounded-[3.5px] p-[5.25px] text-[#99a1af] transition-colors hover:bg-transparent hover:text-[#e7000b]"
            >
              <Flag className="h-3 w-3" />
              <span className="sr-only">Report</span>
            </Button>
          )}
        </DialogTrigger>
      ) : null}

      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-160 flex-col gap-4 overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-lg sm:p-6"
      >
        {/* Close */}
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-1.75 right-1.75 h-8 w-8 cursor-pointer rounded-sm p-0 text-[#4a5565]/70 hover:bg-transparent hover:text-[#1f2937]"
          >
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </Button>
        </DialogClose>

        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fef2f2]">
            <Flag className="h-[17.5px] w-[17.5px] text-[#e7000b]" />
          </div>
          <div className="flex flex-col gap-1.5">
            <DialogTitle className="text-lg leading-7 font-semibold text-[#030213]">
              Report Discussion
            </DialogTitle>
            <p className="text-sm leading-5 font-normal text-[#6a7282]">
              Help us keep the community professional
            </p>
          </div>
        </div>

        <Separator />

        <fetcher.Form method="post" className="flex min-h-0 flex-1 flex-col">
          <input
            type="hidden"
            name="actionType"
            value={isAnswer ? "report-answer" : "report-question"}
          />
          <input
            type="hidden"
            name={isAnswer ? "answerId" : "questionId"}
            value={id}
          />
          <input type="hidden" name="typeId" value={selectedReason ?? ""} />
          {/* Scrollable body */}
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-1 pb-4 sm:pb-5">
            {/* Reporting post preview */}
            {title && (
              <div className="flex flex-col gap-[3.5px] rounded-2xl border border-[#f3f4f6] bg-[#f8fafc] px-3 py-3">
                <p className="text-[12px] leading-4.5 font-medium text-[#99a1af]">
                  Reporting Post:
                </p>
                <p className="line-clamp-6 text-[14px] leading-5.25 font-normal text-[#344256]">
                  "{title}"
                </p>
              </div>
            )}

            {/* Reason selector */}
            <div className="flex flex-col gap-3">
              <Label className="text-[14px] leading-5.25 font-bold text-[#344256]">
                Reason for Reporting
              </Label>
              <div className="flex flex-col gap-1.75">
                {reportReasons &&
                  reportReasons.map((v) => {
                    const isSelected = selectedReason === v.id;
                    return (
                      <div
                        key={v.id}
                        onClick={() => setSelectedReason(v.id)}
                        className={`h-10.5 w-full cursor-pointer content-center rounded-2xl border px-3.5 text-[13px] leading-[19.5px] font-medium transition-colors ${
                          isSelected
                            ? "border-[#ffc9c9] bg-[#fef2f2] text-[#e7000b]"
                            : "border-[#f3f4f6] bg-white text-[#4a5565] hover:border-[#ffc9c9] hover:bg-[#fef2f2] hover:text-[#e7000b]"
                        }`}
                      >
                        {v.reason}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Additional details */}
            <div className="flex flex-col gap-3">
              <Label className="text-[14px] leading-5.25 text-[#344256]">
                <span className="font-bold">Additional Details</span>{" "}
                <span className="font-normal text-[#9eacc0] italic">
                  (optional)
                </span>
              </Label>
              <Textarea
                name="description"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Tell us more about why you are reporting this..."
                rows={4}
                maxLength={REPORT_DESCRIPTION_MAX_LENGTH}
                className="w-full rounded-2xl border-[#f1f5f9] bg-[#f8fafc] px-3.5 py-[10.5px] text-[14px] leading-5.25 font-medium text-[#344256] placeholder:font-medium placeholder:text-[#9eacc0] focus-visible:ring-[#e7000b]/20"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-3 flex flex-col-reverse gap-2 sm:mt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              className="h-9 w-full rounded-lg border-[#e1e7ef] px-3 text-sm font-medium text-[#1d283a] hover:bg-[#f8fafc] sm:h-8 sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!selectedReason || isSubmitting}
              className="h-9 w-full rounded-lg bg-[#FB3748] px-3 text-sm font-medium text-white hover:bg-[#e7000b] disabled:opacity-50 sm:h-8 sm:w-auto"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-1.5">
                  <Spinner className="size-3.5" />
                  Submitting...
                </span>
              ) : (
                "Submit report"
              )}
            </Button>
          </div>
        </fetcher.Form>
      </DialogContent>

      <AlertMessageDialog
        open={!!errorMessage}
        onOpenChange={(next) => {
          if (!next) setErrorMessage(null);
        }}
        title="Unable to Submit Report"
        description={errorMessage ?? undefined}
        onConfirm={() => setErrorMessage(null)}
      />
    </Dialog>
  );
}
