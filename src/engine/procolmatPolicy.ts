import { generateBotResponse, type ChatMessage } from "./procolmatChatEngine";
import { EMPRESA_PROCOLMAT } from "../data/catalogoProcolmat";

export const FALLBACK_TEXT = "Ahora no puedo ayudarte con eso, pero te puedo agendar con un asesor.";
export const SOURCE_LABEL = "Fuente: Portafolio Técnico PROCOLMAT – procolmat.com";

export const SUGERENCIAS_PROTOTIPO = [
  "¿Qué pegante necesito para porcelanato?",
  "Soluciones para humedad y piscinas",
  "Diferencia entre pegante cerámico y alto desempeño",
  "Quiero asesoría para mi proyecto",
];

const PRICE_RE = /\b(precio|precios|cuanto (vale|cuesta|valen|cuestan)|costo|costos|valor|tarifa|cotiza\w*)\b/;

function norm(t: string) {
  return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export type BotReply = Omit<ChatMessage, "id" | "timestamp"> & { conFuente?: boolean };

function fallback(): BotReply {
  return {
    sender: "bot",
    text: FALLBACK_TEXT,
    esFallback: true,
    whatsappCta: { label: `Agendar con un asesor (${EMPRESA_PROCOLMAT.whatsappNumero})`, url: EMPRESA_PROCOLMAT.whatsappUrl },
  };
}

/** Wraps the local engine: never exposes prices, tables or file sources. */
const SALUDO_RE = /^(hola|buen[oa]s?( dias| tardes| noches)?|hey|saludos)\b/;
const DESPEDIDA_RE = /\b(gracias|adios|chao|hasta luego|listo)\b/;

export function responder(input: string): BotReply {
  const n = norm(input).replace(/[^\w\s]/g, " ").trim();
  if (DESPEDIDA_RE.test(n)) {
    return {
      sender: "bot",
      text: "¡Gracias a ti por escribirnos! En PROCOLMAT estamos listos para apoyar tu proyecto cuando lo necesites. Si quieres hablar con un asesor, escríbenos por WhatsApp.",
      whatsappCta: { label: `WhatsApp ${EMPRESA_PROCOLMAT.whatsappNumero}`, url: EMPRESA_PROCOLMAT.whatsappUrl },
    };
  }
  if (SALUDO_RE.test(n) && n.split(" ").length <= 4) {
    return {
      sender: "bot",
      text: "¡Hola! Soy el asistente virtual de PROCOLMAT, fabricantes de soluciones constructivas. ¿En qué superficie o proyecto estás trabajando?",
      sugerencias: ["¿Qué pegante necesito para porcelanato?", "Soluciones para humedad y piscinas"],
    };
  }
  if (PRICE_RE.test(norm(input))) return fallback();
  const r = generateBotResponse(input);
  if (r.esFallback) return fallback();
  const text = r.text.replace(/\$\s?[\d.,]+(\s?COP)?/g, "consulta con un asesor");
  const out: BotReply = { sender: "bot", text, conFuente: true };
  if (r.whatsappCta) out.whatsappCta = r.whatsappCta;
  if (r.fuentes) out.fuentes = r.fuentes;
  const sug = r.sugerencias?.filter((s: string) => !PRICE_RE.test(norm(s)));
  if (sug && sug.length) out.sugerencias = sug;
  return out;
}
