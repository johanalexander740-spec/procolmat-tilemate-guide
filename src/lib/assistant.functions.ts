import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { respondWithAssistant } from "./assistant.server";

const historyItemSchema = z.object({
  sender: z.enum(["bot", "user"]),
  text: z.string().min(1).max(4000),
});

const inputSchema = z.object({
  sessionId: z.string().uuid(),
  messages: z.array(historyItemSchema).min(1).max(16),
});

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => respondWithAssistant(data));
