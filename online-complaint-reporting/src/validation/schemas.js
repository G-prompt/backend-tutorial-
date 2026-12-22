const { z } = require("zod");

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const passwordSchema = z.string()
  .min(8)
  .max(72)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 bytes");

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordSchema
}).strict();

const loginSchema = z.object({
  email: emailSchema,
  password: z.string()
    .min(1)
    .max(72)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 bytes")
}).strict();

const incidentDateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Incident date must use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Incident date must be a valid calendar date");

const reportFields = {
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(["safety", "harassment", "theft", "property_damage", "other"]),
  location: z.string().trim().max(200).optional(),
  incidentDate: incidentDateSchema
};

const createReportSchema = z.object(reportFields).strict();
const updateReportSchema = z.object(reportFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "At least one field must be provided");

const updateReportStatusSchema = z.object({
  status: z.enum(["in_review", "resolved", "rejected"]),
  adminNote: z.string().trim().max(2000).optional()
}).strict();

const reportQuerySchema = z.object({
  status: z.enum(["submitted", "in_review", "resolved", "rejected"]).optional(),
  category: z.enum(["safety", "harassment", "theft", "property_damage", "other"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

module.exports = {
  registerSchema,
  loginSchema,
  createReportSchema,
  updateReportSchema,
  updateReportStatusSchema,
  reportQuerySchema
};
