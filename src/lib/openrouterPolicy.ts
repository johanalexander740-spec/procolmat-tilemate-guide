import { GUIAS_PRODUCTOS } from "@/data/catalogoProcolmat";

export const OPENROUTER_MODEL = "google/gemma-4-31b-it:free";

export const ALLOWED_OPENROUTER_MODELS = [OPENROUTER_MODEL] as const;

export const STRUCTURAL_MESSAGE = "No puedo recomendar decisiones estructurales ni confirmar productos para vigas, columnas, cimientos, losas o cargas. Esta decisión debe revisarla un ingeniero estructural u otro profesional calificado que evalúe la obra directamente.";

export function isAllowedFreeModel(model: string): boolean {
  return model.endsWith(":free") && ALLOWED_OPENROUTER_MODELS.includes(model as typeof OPENROUTER_MODEL);
}

export interface RedactionResult {
  text: string;
  redacted: boolean;
}

/** Defense in depth: remove common personal identifiers before any provider call. */
export function redactPersonalData(input: string): RedactionResult {
  let text = input;

  const replacements: Array<[RegExp, string]> = [
    [/\b(?:mi nombre es|me llamo)\s+[\p{L}.'-]+(?:\s+[\p{L}.'-]+){0,3}/giu, "mi nombre es [nombre oculto]"],
    [/\bsoy\s+[\p{Lu}][\p{L}.'-]*(?:\s+[\p{Lu}][\p{L}.'-]*){0,2}/giu, "soy [nombre oculto]"],
    [/\bnombre\s*(?::|=|es)\s*[\p{L}.'-]+(?:\s+[\p{L}.'-]+){0,3}/giu, "nombre: [nombre oculto]"],
    [/\b(?:c[eé]dula|c\.?\s?c\.?|documento(?: de identidad)?|identificaci[oó]n|nit)\s*(?::|=|es|n[úu]mero|no\.?|#)*\s*[a-z0-9.-]{4,20}/giu, "documento: [documento oculto]"],
    [/\b(?:correo(?: electr[oó]nico)?|e-?mail)\s*(?::|=|es)?\s*[^\s,;]+/giu, "correo: [correo oculto]"],
    [/\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/giu, "[correo oculto]"],
    [/\b(?:tel[eé]fono|celular|whatsapp)\s*(?::|=|es)?\s*\+?[\d\s().-]{7,20}/giu, "teléfono: [teléfono oculto] "],
    [/(?<![\w])\+?\d[\d\s().-]{6,}\d(?![\w])/g, "[número oculto]"],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  text = text.replace(/\s{2,}/g, " ").trim();
  return { text, redacted: text !== input.trim() };
}

export function hasStructuralRisk(input: string): boolean {
  const normalized = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return /\b(estructura|estructural|estructurales|viga|vigas|columna|columnas|cimiento|cimientos|fundacion|fundaciones|losa|losas|refuerzo estructural|reforzar estructura|calculo estructural|carga sismica|sismo)\b/.test(normalized);
}

/**
 * The UI supplies real catalog links separately. Reject model text that could
 * introduce an unverifiable price, citation or structural recommendation.
 */
export function validateCatalogAnswer(rawText: string): string | null {
  const { text } = redactPersonalData(rawText);
  const trimmed = text.trim();
  if (trimmed.length < 2 || trimmed.length > 5000) return null;
  if (/https?:\/\/|www\./i.test(trimmed)) return null;
  if (/[$€]|\bCOP\b|\bpesos\b/i.test(trimmed)) return null;
  if (/\b(precio|costo|valor|tarifa|cuesta|cuestan|vale|valen)\b[^.\n]{0,50}\b\d[\d.,]*/i.test(trimmed)) return null;
  if (/\b(viga|vigas|columna|columnas|cimiento|cimientos|c[aá]lculo estructural)\b/i.test(trimmed)) return null;

  const applicationClaim = /\b(para|sirve|recomiend\w*|aplica\w*|compatible|compatibilidad|adecuad\w*|usar|uso|instala\w*|diseñad\w*|formulad\w*|especializad\w*|protecci[oó]n|acabado)\b/i;
  const sentences = trimmed.split(/\n+|(?<=[.!?])\s+/).filter(Boolean);
  for (const sentence of sentences) {
    if (sentence.trim().endsWith("?") || /\b(asesor|profesional)\b/i.test(sentence)) continue;
    if (!applicationClaim.test(sentence)) continue;
    const hasLiteralCatalogFact = GUIAS_PRODUCTOS.some((guide) => sentence.includes(guide.resumenTecnico));
    if (!hasLiteralCatalogFact) return null;
  }

  return trimmed;
}
