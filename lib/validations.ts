import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .regex(/[A-Z]/, "Must contain at least one uppercase letter")
  .regex(/[a-z]/, "Must contain at least one lowercase letter")
  .regex(/[0-9]/, "Must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Must contain at least one special character");

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  password: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: passwordSchema,
});

const retryPolicySchema = z.object({
  maxAttempts: z.number().int().min(1).max(10),
  backoffSeconds: z.number().int().min(1).max(300),
});

const workflowNodeSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "TRIGGER",
    "CONDITION",
    "API_REQUEST",
    "LLM",
    "TRANSFORM",
    "LOOP",
    "DELAY",
    "NOTIFICATION",
    "WEBHOOK",
  ]),
  label: z.string().optional(),
  config: z.record(z.unknown()).optional(),
  retryPolicy: retryPolicySchema.optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});

const workflowEdgeSchema = z.object({
  source: z.string(),
  target: z.string(),
  condition: z.string().optional(),
});

export const workflowDefinitionSchema = z.object({
  nodes: z.array(workflowNodeSchema),
  edges: z.array(workflowEdgeSchema),
});

export const createWorkflowSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(1000).optional(),
  definition: workflowDefinitionSchema,
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED"]).optional(),
  agentId: z.string().optional(),
});

export const updateWorkflowSchema = createWorkflowSchema.partial();

export const createIntegrationSchema = z.object({
  name: z.string().min(1).max(200),
  provider: z.string().min(1),
  config: z.record(z.unknown()),
  webhookSecret: z.string().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
export type CreateIntegrationInput = z.infer<typeof createIntegrationSchema>;
