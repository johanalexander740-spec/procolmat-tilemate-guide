import { afterEach, describe, expect, it, vi } from "vitest";
import { requestOpenRouter } from "@/lib/openrouter.server";
import {
  ALLOWED_OPENROUTER_MODELS,
  hasStructuralRisk,
  isAllowedFreeModel,
  OPENROUTER_MODEL,
  redactPersonalData,
  validateCatalogAnswer,
} from "@/lib/openrouterPolicy";

const successfulBody = {
  choices: [
    {
      message: {
        content: "Pegante Porcelánico: Adhesivo formulado para instalación de porcelanato estándar. ¿Las piezas superan 60×60 cm?",
      },
    },
  ],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("OpenRouter: modelos y privacidad", () => {
  it("admite únicamente el modelo gratuito incluido en la lista blanca", () => {
    expect(isAllowedFreeModel(OPENROUTER_MODEL)).toBe(true);
    expect(ALLOWED_OPENROUTER_MODELS.every((model) => model.endsWith(":free"))).toBe(true);
    expect(isAllowedFreeModel("openai/gpt-4o")).toBe(false);
    expect(isAllowedFreeModel("another/model:free")).toBe(false);
  });

  it("oculta nombre, correo, teléfono y cédula", () => {
    const result = redactPersonalData(
      "Me llamo Persona Ficticia, correo: persona@example.test, teléfono: +57 300 000 0000, cédula: 000000000",
    );

    expect(result.redacted).toBe(true);
    expect(result.text).not.toContain("Persona Ficticia");
    expect(result.text).not.toContain("persona@example.test");
    expect(result.text).not.toContain("300 000 0000");
    expect(result.text).not.toContain("000000000");
  });

  it("detecta consultas que requieren un profesional estructural", () => {
    expect(hasStructuralRisk("¿Qué pegante uso para reforzar una viga?")).toBe(true);
    expect(hasStructuralRisk("¿Qué pegante uso para porcelanato?")).toBe(false);
  });
});

describe("OpenRouter: servidor sin llamadas reales", () => {
  it("sin clave no ejecuta fetch", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    const fetchMock = vi.fn<typeof fetch>();

    const result = await requestOpenRouter(
      [{ sender: "user", text: "¿Qué pegante sirve para porcelanato?" }],
      fetchMock,
    );

    expect(result.status).toBe("missing_key");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envía solo el modelo gratuito permitido y textos ya ocultados", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "unit-test-only");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(successfulBody), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await requestOpenRouter(
      [{
        sender: "user",
        text: "Soy Persona Ficticia, email persona@example.test, teléfono +57 300 000 0000. ¿Qué pegante sirve para porcelanato?",
      }],
      fetchMock,
    );

    expect(result.status).toBe("ok");
    expect(fetchMock).toHaveBeenCalledOnce();
    const init = fetchMock.mock.calls[0]?.[1];
    const payload = JSON.parse(String(init?.body)) as {
      model: string;
      models?: string[];
      messages: Array<{ content: string }>;
    };
    const outboundText = payload.messages.map((message) => message.content).join("\n");

    expect(payload.model).toBe(OPENROUTER_MODEL);
    expect(payload.model.endsWith(":free")).toBe(true);
    expect(payload.models).toBeUndefined();
    expect(outboundText).not.toContain("Persona Ficticia");
    expect(outboundText).not.toContain("persona@example.test");
    expect(outboundText).not.toContain("300 000 0000");
  });

  it("rechaza una respuesta que inventa un precio", () => {
    expect(validateCatalogAnswer("El pegante cuesta $99.999 COP.")).toBeNull();
    expect(validateCatalogAnswer("Consulta la vigencia del precio con un asesor.")).not.toBeNull();
  });

  it("acepta usos literales del catálogo y rechaza compatibilidad inventada", () => {
    expect(validateCatalogAnswer(
      "Pegante Porcelánico: Adhesivo formulado para instalación de porcelanato estándar.",
    )).not.toBeNull();
    expect(validateCatalogAnswer("El Pegante Porcelánico también sirve para piscinas.")).toBeNull();
  });

  it("convierte un error del proveedor en un estado honesto", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "unit-test-only");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 429 }));

    const result = await requestOpenRouter(
      [{ sender: "user", text: "¿Qué pegante sirve para porcelanato?" }],
      fetchMock,
    );

    expect(result).toEqual({ status: "provider_error" });
  });
});
