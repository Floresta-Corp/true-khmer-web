import { useEffect, useRef } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import type {
  ApplicationSourceType,
  ApplicationStatusAction,
} from "~/features/myspace/types";

interface StatusActionResult {
  ok?: boolean;
  error?: string;
}

const SUCCESS_MESSAGES: Record<ApplicationStatusAction, string> = {
  confirm: "Participation confirmed.",
  decline: "Offer declined.",
  withdraw: "Application withdrawn.",
};

export function useMyApplicationStatusAction() {
  const fetcher = useFetcher<StatusActionResult>();
  const pendingAction = useRef<{
    action: ApplicationStatusAction;
    onSuccess?: () => void;
  } | null>(null);

  useEffect(() => {
    if (
      fetcher.state === "submitting" ||
      !fetcher.data ||
      !pendingAction.current
    ) {
      return;
    }

    const { action, onSuccess } = pendingAction.current;
    pendingAction.current = null;

    if (fetcher.data.ok) {
      toast.success(SUCCESS_MESSAGES[action]);
      onSuccess?.();
      return;
    }

    toast.error(fetcher.data.error ?? "Unable to update this application.");
  }, [fetcher.data, fetcher.state]);

  function submitStatusAction(
    sourceType: ApplicationSourceType,
    applicationId: string,
    statusAction: ApplicationStatusAction,
    onSuccess?: () => void,
  ) {
    if (fetcher.state !== "idle") return;

    const formData = new FormData();
    formData.set("actionType", "change-status");
    formData.set("sourceType", sourceType);
    formData.set("applicationId", applicationId);
    formData.set("statusAction", statusAction);
    pendingAction.current = { action: statusAction, onSuccess };

    fetcher.submit(formData, { method: "POST" });
  }

  return {
    isSubmitting: fetcher.state !== "idle",
    submitStatusAction,
  };
}
