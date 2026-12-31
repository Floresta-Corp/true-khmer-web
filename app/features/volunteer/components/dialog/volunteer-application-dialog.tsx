import { useEffect, useRef, useState } from "react";
import { useFetcher, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { Role } from "~/features/volunteer/types/opportunities";
import { BatchApplyApplicationInputSchema } from "~/features/volunteer/types/application";
import { User, FileText, Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogClose,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import ApplicationSubmitSuccessDialog from "./application-submit-success-dialog";
import { cn } from "~/lib/utils";
import { useFeatures } from "~/hooks/use-features";
import { useFileDropPaste } from "~/hooks/use-image-drop-paste";
import { fileMatchesAccept } from "~/lib/file-accept";
import { APPLICATION_DOCUMENT_MAX_SIZE_MB } from "~/features/volunteer/lib/volunteer-validation";

const DOCUMENT_ACCEPT = ".pdf";
const DOCUMENT_MAX_SIZE = APPLICATION_DOCUMENT_MAX_SIZE_MB * 1024 * 1024;

interface VolunteerApplicationDialogProps {
  roles: Role[];
  selectedRoleIds: string[];
  topPickRoleId: string | null;
  opportunityTitle: string;
  trigger?: React.ReactNode;
  /** Called when the API rejects the application because a role filled up. */
  onRoleFull?: () => void;
}

interface ApiError {
  status: number;
  code: string | undefined;
  details: {
    ok: false;
    error: string;
  };
}

export default function VolunteerApplicationDialog({
  roles,
  selectedRoleIds,
  topPickRoleId,
  opportunityTitle,
  trigger,
  onRoleFull,
}: VolunteerApplicationDialogProps & { disableApplyButton?: boolean }) {
  const { id: opportunityId } = useParams();
  const fetcher = useFetcher();
  const { points: pointsVisible } = useFeatures();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    availability: "",
    relevantExperience: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Read through a ref so a new callback does not replay the last result's toast.
  const onRoleFullRef = useRef(onRoleFull);
  useEffect(() => {
    onRoleFullRef.current = onRoleFull;
  }, [onRoleFull]);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      const data = fetcher.data as {
        ok: boolean;
        data?: unknown;
        error?: string;
        code?: string;
      };
      if (data.ok) {
        toast.success("Application submitted successfully");
        setFormData({
          availability: "",
          relevantExperience: "",
        });
        setFiles([]);
        setErrors({});
        setOpen(false);
        setSuccessDialogOpen(true);
      } else if (data.code === "ROLE_FULL") {
        toast.error(
          "One or more selected roles are now full. Your selection has been kept.",
        );
        onRoleFullRef.current?.();
      } else if (data.error) {
        toast.error(data.error);
      }
    }
  }, [fetcher.state, fetcher.data]);

  const addFiles = (incoming: File[]) => {
    const acceptedFiles = incoming.filter((file) =>
      fileMatchesAccept(file, DOCUMENT_ACCEPT),
    );
    if (acceptedFiles.length < incoming.length) {
      toast.error("Only PDF files can be added");
    }
    const newFiles = acceptedFiles.filter((file) => {
      if (file.size <= DOCUMENT_MAX_SIZE) return true;
      toast.error(
        `${file.name} is too large. Maximum file size is ${APPLICATION_DOCUMENT_MAX_SIZE_MB} MB.`,
      );
      return false;
    });
    if (newFiles.length > 0) {
      const fileKey = (file: File) =>
        `${file.name}-${file.size}-${file.lastModified}`;
      const existingFileKeys = new Set(files.map(fileKey));
      const duplicates = newFiles.filter((f) =>
        existingFileKeys.has(fileKey(f)),
      );

      if (duplicates.length > 0) {
        toast.error("This file has already been added");
      }

      const uniqueNewFiles = newFiles.filter(
        (f) => !existingFileKeys.has(fileKey(f)),
      );

      if (uniqueNewFiles.length > 0) {
        setFiles((prev) => [...prev, ...uniqueNewFiles]);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.files;
          return next;
        });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = "";
    addFiles(selectedFiles);
  };

  const documentDrop = useFileDropPaste<HTMLDivElement>({
    onFiles: addFiles,
    disabled: !open,
  });

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = () => {
    const availableRoleIds = selectedRoleIds.filter((id) =>
      roles.some((role) => role.id === id && role.remaining > 0),
    );
    if (availableRoleIds.length === 0) {
      toast.error(
        selectedRoleIds.length > 0
          ? "All of your selected roles are now full. Please choose another role."
          : "Please select at least one role",
      );
      return;
    }

    const validationResult = BatchApplyApplicationInputSchema.safeParse({
      roleIds: availableRoleIds,
      topPickRoleId:
        topPickRoleId && availableRoleIds.includes(topPickRoleId)
          ? topPickRoleId
          : null,
      availability: formData.availability,
      relevantExperience: formData.relevantExperience,
    });
    if (!validationResult.success) {
      const fieldErrors: Record<string, string> = {};
      validationResult.error.issues.forEach((issue) => {
        const path = issue.path[0] as string;
        if (!fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    const submitData = new FormData();
    submitData.append("actionType", "apply-batch-application");

    const submitPayload = {
      opportunityId,
      roleIds: validationResult.data.roleIds,
      topPickRoleId: validationResult.data.topPickRoleId,
      availability: formData.availability,
      relevantExperience: formData.relevantExperience,
    };

    submitData.append("data", JSON.stringify(submitPayload));

    if (files && files.length > 0) {
      files.forEach((file) => {
        submitData.append("files", file);
      });
    }

    fetcher.submit(submitData, {
      method: "POST",
      encType: "multipart/form-data",
    });
  };

  const selectedRoles = roles.filter(
    (r) => selectedRoleIds.includes(r.id) && r.remaining > 0,
  );
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-h-[90vh] flex-col rounded-[14px] border border-[#e1e7ef] p-0 sm:min-w-lg [&>button]:top-5.5 [&>button]:right-6 [&>button]:rounded-full [&>button]:p-1.5 [&>button]:text-[#99a1af] [&>button]:opacity-100">
        <div className="mb-6 shrink-0 border-b border-[#f3f4f6] px-4 pt-5 pb-3.75 sm:px-6">
          <h2 className="text-[18px] leading-[25.2px] font-semibold text-[#030213] sm:text-[20px]">
            Volunteer Application
          </h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
          <div className="mb-5 flex items-center gap-3.5 rounded-[14px] border-[0.8px] border-[rgba(47,111,228,0.1)] bg-[#f0f6ff] px-[18.3px] py-[20.8px]">
            <div className="flex size-8.75 items-center justify-center rounded-2xl bg-[#2f6fe4]">
              <User className="size-6 text-white" />
            </div>
            <div>
              <p className="text-[13px] leading-[19.5px] font-bold text-[#2f6fe4]">
                Your True Khmer profile will be automatically shared
              </p>
              <p className="text-[11px] leading-[16.5px] font-medium text-[rgba(47,111,228,0.7)]">
                {pointsVisible
                  ? "The project owner will see your profile, tier, and details."
                  : "The project owner will see your profile and details."}
              </p>
            </div>
          </div>

          {selectedRoles.length > 0 && (
            <div className="mb-6 space-y-2">
              <p className="ml-1 text-xs font-black tracking-widest text-gray-400 uppercase">
                Roles of Interest
              </p>
              <div className="space-y-2">
                {selectedRoles.map((role) => (
                  <div
                    key={role.id}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-3 py-2 text-sm",
                      topPickRoleId === role.id
                        ? "border-[#2f6fe4] bg-[#f0f6ff]"
                        : "border-[#e1e7ef] bg-[#f8fafc]",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      {topPickRoleId === role.id && (
                        <Star className="size-3.5 shrink-0 fill-[#2f6fe4] text-[#2f6fe4]" />
                      )}
                      <span className="truncate font-medium text-[#030213]">
                        {role.title}
                      </span>
                      {topPickRoleId === role.id && (
                        <span className="shrink-0 text-[10px] font-semibold text-[#2f6fe4] uppercase">
                          Top Pick
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mb-6 space-y-2">
            <label
              htmlFor="availability"
              className="ml-1 text-xs font-black tracking-widest text-gray-400 uppercase"
            >
              Why do you want to join this project?{" "}
              <span className="text-red-500" aria-hidden="true">
                *
              </span>
            </label>
            <Textarea
              id="availability"
              value={formData.availability}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  availability: e.target.value,
                }));
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.availability;
                  return next;
                });
              }}
              aria-invalid={!!errors.availability}
              aria-required="true"
              placeholder="e.g. Weekend only, 2-4 hours per week..."
              className={cn(
                "h-21 w-full resize-none rounded-lg border bg-[#f8fafc] px-3 py-3 text-sm font-medium text-[#364153] placeholder:text-[#65758b] focus-visible:ring-0",
                errors.availability
                  ? "border-red-500 focus-visible:border-red-500"
                  : "border-transparent focus-visible:border-[#2f6fe4]",
              )}
            />
            {errors.availability && (
              <p className="text-[11px] font-medium text-red-500" role="alert">
                {errors.availability}
              </p>
            )}
          </div>

          <div className="mb-5 space-y-2">
            <label
              htmlFor="experience"
              className="ml-1 text-xs font-black tracking-widest text-gray-400 uppercase"
            >
              Relevant experience{" "}
              <span className="text-red-500" aria-hidden="true">
                *
              </span>
            </label>
            <Textarea
              id="experience"
              value={formData.relevantExperience}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  relevantExperience: e.target.value,
                }));
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.relevantExperience;
                  return next;
                });
              }}
              aria-invalid={!!errors.relevantExperience}
              aria-required="true"
              placeholder="Briefly describe your experience relevant to this role..."
              className={cn(
                "h-23.75 w-full resize-none rounded-lg border bg-[#f8fafc] px-3 py-3 text-sm font-medium text-[#364153] placeholder:text-[#65758b] focus-visible:ring-0",
                errors.relevantExperience
                  ? "border-red-500 focus-visible:border-red-500"
                  : "border-transparent focus-visible:border-[#2f6fe4]",
              )}
            />
            {errors.relevantExperience && (
              <p className="text-[11px] font-medium text-red-500" role="alert">
                {errors.relevantExperience}
              </p>
            )}
          </div>

          <div
            ref={documentDrop.ref}
            {...documentDrop.dropZoneProps}
            className={cn(
              "-mx-2 rounded-xl border border-dashed border-transparent px-2 py-1 transition-colors",
              documentDrop.isDragging && "border-[#2f6fe4] bg-[#eff6ff]",
            )}
          >
            <div className="mb-5 flex justify-between">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept={DOCUMENT_ACCEPT}
                multiple
              />
              <p className="text-sm leading-5.25 font-medium">
                Supporting Documents (Optional)
              </p>
              <Button
                type="button"
                variant="ghost"
                className="text-sm leading-4.5 font-semibold"
                onClick={handleTriggerUpload}
              >
                + Add
              </Button>
            </div>
            <p className="-mt-4 mb-3 text-[11px] text-[#65758b]">
              PDF only, up to {APPLICATION_DOCUMENT_MAX_SIZE_MB} MB each — click
              Add, or drag and drop files here
            </p>
            {errors.files && (
              <p className="text-[11px] font-medium text-red-500" role="alert">
                {errors.files}
              </p>
            )}

            <div className="space-y-2">
              {files.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="rounded-lg border border-[#f1f5f9] p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="size-6 text-[#2f6fe4]" />
                      <p className="text-xs leading-[19.5px] font-medium text-[#0a0a0a]">
                        {file.name}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      className="rounded-full bg-[#f8fafc] px-3 py-1 text-xs leading-[19.5px] font-medium text-[#ef4444] hover:text-[#dc2626]"
                      onClick={() => handleRemoveFile(index)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse items-center justify-end gap-2.5 px-4 pb-4 sm:flex-row sm:px-6 sm:pb-6">
          <DialogClose asChild>
            <Button
              variant="outline"
              className="h-10 w-full rounded-lg px-6 text-sm sm:w-auto"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            className="h-10 w-full rounded-lg bg-[#2f6fe4] px-6 text-sm text-[#f8fafc] hover:bg-[#245fca] sm:w-auto"
            onClick={handleSubmit}
            disabled={fetcher.state !== "idle"}
          >
            {fetcher.state === "idle" ? "Submit Application" : "Submitting..."}
          </Button>
        </div>
      </DialogContent>

      <ApplicationSubmitSuccessDialog
        open={successDialogOpen}
        onViewPost={() => navigate("/my-applications")}
        onOpenChange={setSuccessDialogOpen}
        applicationName={opportunityTitle}
      />
    </Dialog>
  );
}
