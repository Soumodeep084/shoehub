import { z } from "zod";

/**
 * Validation schema for mobile client chat requests
 */
export const chatRequestSchema = z.object({
  message: z
    .string({
      error: "Message is required",
    })
    .trim()
    .min(1, "Message cannot be empty")
    .max(1000, "Message cannot exceed 1,000 characters"),
  conversationId: z
    .string()
    .trim()
    .uuid("Invalid conversation ID format")
    .optional(),
});

export type ChatRequestBody = z.infer<typeof chatRequestSchema>;