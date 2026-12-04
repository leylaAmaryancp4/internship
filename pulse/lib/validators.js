import { z } from "zod";

export const questionSchema = z.object({
  type: z.enum(["RATING", "SINGLE_CHOICE", "MULTIPLE_CHOICE", "YES_NO", "TEXT"]),
  prompt: z.string().trim().min(1, "Every question needs a prompt.").max(500),
  required: z.boolean().default(true),
  allowComment: z.boolean().default(false),
  minRating: z.number().int().min(1).max(10).default(1),
  maxRating: z.number().int().min(2).max(10).default(5),
  options: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
  category: z.string().trim().max(80).optional().nullable(),
  comparableKey: z.string().trim().regex(/^[a-z0-9_]+$/, "Use lowercase letters, numbers, and underscores for the comparison key.").optional().nullable().or(z.literal(""))
});

export const surveyWriteSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(160),
  description: z.string().trim().max(2000).optional().nullable(),
  anonymity: z.enum(["ANONYMOUS", "IDENTIFIED"]).default("ANONYMOUS"),
  allowResubmit: z.boolean().default(false),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  reminderOffsetsHours: z.array(z.number().int().min(1).max(24 * 30)).max(8).default([]),
  minSampleSize: z.number().int().min(3).max(500).default(5),
  groupIds: z.array(z.string().min(1)).max(50).default([]),
  questions: z.array(questionSchema).max(40).default([])
});

export const schedulePatchSchema = z.object({
  description: z.string().trim().max(2000).optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  reminderOffsetsHours: z.array(z.number().int().min(1).max(24 * 30)).max(8).optional()
});

export const answerSchema = z.object({
  questionId: z.string().min(1),
  ratingValue: z.number().int().min(0).max(10).optional().nullable(),
  textValue: z.string().max(4000).optional().nullable(),
  choiceValues: z.array(z.string().max(200)).max(20).optional().default([]),
  comment: z.string().max(2000).optional().nullable()
});

export const responseSchema = z.object({
  answers: z.array(answerSchema).max(40)
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(100),
  role: z.enum(["ADMIN", "EDU_LEAD", "ADMIN_LEAD", "DIRECTOR", "STUDENT"]),
  groupIds: z.array(z.string()).max(20).optional().default([])
});

export const userPatchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(["ADMIN", "EDU_LEAD", "ADMIN_LEAD", "DIRECTOR", "STUDENT"]).optional(),
  active: z.boolean().optional(),
  password: z.string().min(8).max(100).optional(),
  groupIds: z.array(z.string()).max(20).optional()
});

export const groupCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().nullable()
});

export const groupPatchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  archived: z.boolean().optional(),
  addUserId: z.string().optional(),
  removeUserId: z.string().optional(),
  addLecturer: z.object({
    userId: z.string(),
    courseName: z.string().trim().min(2).max(120)
  }).optional(),
  removeLecturerId: z.string().optional()
});

export const issueCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(3).max(4000),
  category: z.enum(["EDUCATIONAL", "ADMINISTRATIVE", "OTHER"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  ownerId: z.string().min(1),
  dueDate: z.string().datetime(),
  surveyId: z.string().optional().nullable(),
  themeId: z.string().optional().nullable()
});

export const issuePatchSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().min(3).max(4000).optional(),
  category: z.enum(["EDUCATIONAL", "ADMINISTRATIVE", "OTHER"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "REOPENED"]).optional(),
  ownerId: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  resolution: z.string().trim().max(4000).optional().nullable(),
  reopenReason: z.string().trim().max(2000).optional().nullable()
});

export const themePatchSchema = z.object({
  action: z.enum(["rename", "dismiss", "approve", "merge", "split"]),
  label: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  intoThemeId: z.string().optional(),
  commentIds: z.array(z.string()).optional()
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});
