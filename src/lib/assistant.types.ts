import type { BotReply } from "@/engine/procolmatPolicy";

export interface AssistantHistoryItem {
  sender: "bot" | "user";
  text: string;
}

export interface AssistantInput {
  sessionId: string;
  messages: AssistantHistoryItem[];
}

export type AssistantOrigin = "openrouter" | "local";

export interface AssistantResult {
  reply: BotReply;
  origin: AssistantOrigin;
  model?: string;
  notice?: string;
}
