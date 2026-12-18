import { beforeEach, describe, expect, it, vi } from "vitest";
import { respondWithAssistant } from "@/lib/assistant.server";
import { requestOpenRouter } from "@/lib/openrouter.server";
import { OPENROUTER_MODEL } from "@/lib/openrouterPolicy";
import type { AssistantInput } from "@/lib/assistant.types";

vi.mock("@/lib/openrouter.server", () => ({
  requestOpenRouter: vi.fn(),
}));

const requestMock = vi.mocked(requestOpenRouter);
const input: AssistantInput = {
  sessionId: "00000000-0000-4000-8000-000000000001",
  messages: [{ sender: "user", text: "¿Qué pegante necesito para porcelanato?" }],
};

beforeEach(() => {
  requestMock.mockReset();
});

describe("orquestación del asistente", () => {
  it("sin clave conserva la respuesta local y lo comunica", async () => {
    requestMock.mockResolvedValue({ status: "missing_key" });

    const result = await respondWithAssistant(input);

    expect(result.origin).toBe("local");
    expect(result.notice).toContain("OpenRouter no está configurado");
    expect(result.reply.text).toContain("Pegante Porcelánico");
  });

  it("una respuesta válida se identifica como OpenRouter y conserva fuentes reales", async () => {
    requestMock.mockResolvedValue({
      status: "ok",
      model: OPENROUTER_MODEL,
      text: "Pegante Porcelánico: Adhesivo formulado para instalación de porcelanato estándar. ¿Las piezas superan 60×60 cm?",
    });

    const result = await respondWithAssistant(input);

    expect(result.origin).toBe("openrouter");
    expect(result.model).toBe(OPENROUTER_MODEL);
    expect(result.reply.conFuente).toBe(true);
    expect(result.reply.fuentes?.map((source) => source.id)).toEqual(["web", "csv"]);
  });

  it("el proveedor recibe la versión con datos personales ocultos", async () => {
    requestMock.mockResolvedValue({
      status: "ok",
      model: OPENROUTER_MODEL,
      text: "El catálogo registra Pegante Porcelánico para porcelanato estándar.",
    });

    await respondWithAssistant({
      sessionId: input.sessionId,
      messages: [{
        sender: "user",
        text: "Me llamo Persona Ficticia, correo persona@example.test, cédula 000000000. ¿Qué pegante necesito para porcelanato?",
      }],
    });

    const history = requestMock.mock.calls[0]?.[0] ?? [];
    const outboundText = history.map((message) => message.text).join("\n");
    expect(outboundText).not.toContain("Persona Ficticia");
    expect(outboundText).not.toContain("persona@example.test");
    expect(outboundText).not.toContain("000000000");
  });

  it("una consulta estructural no llega al proveedor", async () => {
    const result = await respondWithAssistant({
      sessionId: input.sessionId,
      messages: [{ sender: "user", text: "¿Qué producto recomiendas para una columna estructural?" }],
    });

    expect(result.origin).toBe("local");
    expect(result.reply.text).toContain("ingeniero estructural");
    expect(requestMock).not.toHaveBeenCalled();
  });
});
