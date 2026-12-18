import { describe, expect, it } from "vitest";
import { FALLBACK_TEXT, responder } from "@/engine/procolmatPolicy";

describe("política de respuestas", () => {
  it("pedir precios devuelve el mensaje de asesor", () => {
    expect(responder("¿Cuál es el precio del pegante?").text).toBe(FALLBACK_TEXT);
  });
  it("preguntas fuera de alcance devuelven el mensaje de asesor", () => {
    expect(responder("xyzqw receta de pasta").text).toBe(FALLBACK_TEXT);
  });
  it("respuestas válidas no incluyen tabla de precios", () => {
    const r = responder("¿Qué pegante necesito para porcelanato?");
    expect(r.productos).toBeUndefined();
    expect(r.conFuente).toBe(true);
  });
});

describe("saludos y despedidas", () => {
  it("saludo se presenta como fabricante y pregunta por el proyecto", () => {
    const t = responder("Buenos días").text;
    expect(t).toContain("fabricantes");
    expect(t).toContain("proyecto");
  });
  it("despedida deja el enlace de WhatsApp", () => {
    expect(responder("gracias, chao").whatsappCta?.url).toBe("https://wa.me/573175152559");
  });
});
