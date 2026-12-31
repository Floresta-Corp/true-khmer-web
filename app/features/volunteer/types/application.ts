import * as z from "zod";
import { RoleSchema } from "./opportunities";

export const SupportingDocumentSchema = z.object({
  name: z.string(),
  key: z.string(),
});
export type SupportingDocument = z.infer<typeof SupportingDocumentSchema>;

export const ApplyApplicationInputSchema = z.object({
  roleId: z.string(),
  availability: z
    .string()
    .trim()
    .min(1, "Availability is required")
    .max(500, "Availability must be 500 characters or fewer"),
  relevantExperience: z
    .string()
    .trim()
    .min(1, "Relevant experience is required")
    .max(5000, "Relevant experience must be 5000 characters or fewer"),
  supportingDocuments: z.array(SupportingDocumentSchema).optional(),
});

// Batch apply input schema extends the standard apply input with topPickRoleId and multiple roleIds
export const BatchApplyApplicationInputSchema =
  ApplyApplicationInputSchema.omit({ roleId: true })
    .extend({
      topPickRoleId: z.string().nullable(),
      roleIds: z.array(z.string()).nonempty(),
    })
    .refine(
      (data) =>
        data.topPickRoleId === null ||
        data.roleIds.includes(data.topPickRoleId),
      { message: "topPickRoleId must be null or one of the selected roleIds" },
    );
export type BatchApplyApplicationInput = z.infer<
  typeof BatchApplyApplicationInputSchema
>;
export type ApplyApplicationInput = z.infer<typeof ApplyApplicationInputSchema>;

export const ApplicationSchema = z.object({
  id: z.string(),
  opportunityId: z.string(),
  role: RoleSchema,
  availability: z.string(),
  relevantExperience: z.string(),
  supportingDocuments: z.array(SupportingDocumentSchema),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Application = z.infer<typeof ApplicationSchema>;

export const ApplyApplicationResponseSchema = z.object({
  ok: z.boolean(),
  application: ApplicationSchema,
});
export type ApplyApplicationResponse = z.infer<
  typeof ApplyApplicationResponseSchema
>;

export const UploadApplicationDocumentSchema = z.object({
  opportunityId: z.string(),
  files: z.array(
    z.object({
      fileName: z.string(),
      contentType: z.string(),
      fileSize: z.number(),
    }),
  ),
});
export type UploadApplicationDocumentInput = z.infer<
  typeof UploadApplicationDocumentSchema
>;

export const UploadApplicationDocumentResponseSchema = z.object({
  ok: z.boolean(),
  uploads: z.array(
    z.object({
      uploadUrl: z.string(),
      method: z.string(),
      requiredHeaders: z.object({
        "Content-Length": z.string(),
        "Content-Type": z.string(),
      }),
      supportingDocument: SupportingDocumentSchema,
      expiresInSeconds: z.number(),
    }),
  ),
});
export type UploadApplicationDocumentResponse = z.infer<
  typeof UploadApplicationDocumentResponseSchema
>;
