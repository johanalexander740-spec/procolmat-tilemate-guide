import { responder, type BotReply } from "@/engine/procolmatPolicy";
import type { AssistantInput, AssistantResult } from "./assistant.types";
import { requestOpenRouter } from "./openrouter.server";
import { hasStructuralRisk, redactPersonalData, STRUCTURAL_MESSAGE } from "./openrouterPolicy";

const STRUCTURAL_REPLY: BotReply = {
  sender: "bot",
  text: STRUCTURAL_MESSAGE,
};

function withNotice(result: AssistantResult, notice?: string): AssistantResult {
  if (!notice) return result;
  return { ...result, notice: [result.notice, notice].filter(Boolean).join(" ") };
}

export async function respondWithAssistant(input: AssistantInput): Promise<AssistantResult> {
  const sanitizedMessages = input.messages.map((message) => ({
    sender: message.sender,
    ...redactPersonalData(message.text),
  }));
  const latest = sanitizedMessages.at(-1);
  if (!latest || latest.sender !== "user") throw new Error("La conversación no tiene una pregunta válida.");

  const privacyNotice = sanitizedMessages.some((message) => message.redacted)
    ? "Se ocultaron datos personales antes de consultar al proveedor."
    : undefined;

  if (hasStructuralRisk(latest.text)) {
    return withNotice({ reply: STRUCTURAL_REPLY, origin: "local" }, privacyNotice);
  }

  const localReply = responder(latest.text);

  // Prices, greetings, farewells and out-of-scope questions stay deterministic.
  if (!localReply.conFuente || localReply.esFallback) {
    return withNotice({ reply: localReply, origin: "local" }, privacyNotice);
  }

  const result = await requestOpenRouter(sanitizedMessages);

  if (result.status === "missing_key") {
    return withNotice(
      {
        reply: localReply,
        origin: "local",
        notice: "OpenRouter no está configurado; se respondió con el catálogo local.",
      },
      privacyNotice,
    );
  }

  if (result.status === "provider_error") {
    return withNotice(
      {
        reply: localReply,
        origin: "local",
        notice: "OpenRouter no respondió; se muestra una respuesta honesta del catálogo local.",
      },
      privacyNotice,
    );
  }

  if (result.status === "invalid_response") {
    return withNotice(
      {
        reply: localReply,
        origin: "local",
        notice: "La respuesta de OpenRouter no superó la validación del catálogo; se usó el modo local.",
      },
      privacyNotice,
    );
  }

  const aiReply: BotReply = {
    sender: "bot",
    text: result.text,
    conFuente: true,
    ...(localReply.fuentes ? { fuentes: localReply.fuentes } : {}),
    ...(localReply.whatsappCta ? { whatsappCta: localReply.whatsappCta } : {}),
    ...(localReply.sugerencias ? { sugerencias: localReply.sugerencias } : {}),
  };

  return withNotice(
    { reply: aiReply, origin: "openrouter", model: result.model },
    privacyNotice,
  );
}
