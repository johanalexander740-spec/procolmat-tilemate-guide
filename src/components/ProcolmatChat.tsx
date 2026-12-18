import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { AlertTriangle, ExternalLink, Send, UserRound } from "lucide-react";
import type { ChatMessage } from "../engine/procolmatChatEngine";
import { SOURCE_LABEL, SUGERENCIAS_PROTOTIPO } from "../engine/procolmatPolicy";
import { FUENTES_PROCOLMAT } from "../data/catalogoProcolmat";
import type { AssistantOrigin } from "../lib/assistant.types";

export type UIMessage = ChatMessage & {
  conFuente?: boolean;
  origin?: AssistantOrigin;
  model?: string;
  notice?: string;
};

interface Props {
  messages: UIMessage[];
  isThinking: boolean;
  onSendMessage: (text: string) => void;
  onHighlightForm: () => void;
}

export const ProcolmatChat: FC<Props> = ({ messages, isThinking, onSendMessage, onHighlightForm }) => {
  const [value, setValue] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isThinking]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = value.trim();
    if (!t || isThinking) return;
    onSendMessage(t);
    setValue("");
  };

  return (
    <section aria-label="Chat PROCOLMAT" className="flex-1 min-h-0 flex flex-col bg-canvas">
      <div role="alert" className="shrink-0 flex items-start gap-2.5 px-4 py-3 bg-industrial text-ink border-b-2 border-ink">
        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs sm:text-sm font-semibold leading-snug">
          Estás hablando con una IA y esta puede cometer errores. Verifica la información técnica antes de ejecutar tu obra.
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-5">
        {messages.length === 0 && !isThinking && (
          <div className="min-h-full flex items-center justify-center">
            <div className="max-w-xl w-full bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm space-y-5 text-center">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-widest text-industrial">Asistente técnico</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">PROCOLMAT</h1>
                <p className="text-sm text-muted-foreground">Fabricantes de soluciones constructivas. Pregúntame qué producto necesitas para tu obra.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {SUGERENCIAS_PROTOTIPO.map((s) => (
                  <button key={s} type="button" onClick={() => onSendMessage(s)} className="px-3.5 py-3 text-sm font-medium text-ink bg-canvas border border-border hover:border-industrial hover:bg-industrial/5 rounded-lg transition-colors">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((m) =>
          m.sender === "user" ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[85%] bg-ink text-canvas rounded-2xl rounded-br-sm px-4 py-3 text-sm">
                <p className="whitespace-pre-line">{m.text}</p>
                <p className="mt-1 text-right text-[11px] text-canvas/50 font-mono">{m.timestamp}</p>
              </div>
            </div>
          ) : (
            <div key={m.id} className="flex justify-start">
              <div className="max-w-[90%] bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3.5 text-sm text-ink space-y-3">
                <div className="flex justify-between items-start gap-4 text-xs text-muted-foreground">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">PROCOLMAT IA</span>
                    {m.origin && (
                      <span
                        className="px-2 py-0.5 rounded bg-muted text-[10px] font-semibold text-ink"
                        title={m.model ?? "Respuesta determinista del catálogo local"}
                        data-testid={`origin-${m.origin}`}
                      >
                        {m.origin === "openrouter" ? "OpenRouter · gratis" : "Catálogo local"}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono">{m.timestamp}</span>
                </div>
                <p className="whitespace-pre-line leading-relaxed">{m.text}</p>
                {m.notice && (
                  <p role="status" className="text-xs leading-relaxed bg-industrial/10 border-l-2 border-industrial px-2.5 py-2 text-ink">
                    {m.notice}
                  </p>
                )}
                {m.whatsappCta && (
                  <div className="flex flex-wrap gap-2">
                    <a href={m.whatsappCta.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-ink bg-industrial hover:bg-industrial-dark rounded-lg transition-colors">
                      {m.whatsappCta.label} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {m.esFallback && (
                      <button type="button" onClick={onHighlightForm} className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-ink border border-ink/20 hover:border-industrial rounded-lg">
                        <UserRound className="w-3.5 h-3.5" /> Dejar mis datos
                      </button>
                    )}
                  </div>
                )}
                {m.conFuente && (
                  <div className="space-y-1.5">
                    <p className="inline-block text-[11px] text-muted-foreground bg-muted px-2 py-1 rounded">{SOURCE_LABEL}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {(m.fuentes?.length ? m.fuentes : [FUENTES_PROCOLMAT.web]).map((fuente) => (
                        <a
                          key={fuente.id}
                          href={fuente.url}
                          target={fuente.url.startsWith("http") ? "_blank" : undefined}
                          rel={fuente.url.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink underline decoration-industrial underline-offset-2"
                        >
                          {fuente.etiqueta} <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {m.sugerencias && m.sugerencias.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.sugerencias.map((s) => (
                      <button key={s} type="button" disabled={isThinking} onClick={() => onSendMessage(s)} className="px-2.5 py-1.5 text-xs font-medium bg-muted hover:bg-industrial/10 border border-border hover:border-industrial rounded-lg">
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {isThinking && (
          <div className="flex justify-start" aria-live="polite">
            <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-3">
              <div className="flex gap-1" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-industrial thinking-dot-1" />
                <span className="w-2 h-2 rounded-full bg-ink thinking-dot-2" />
                <span className="w-2 h-2 rounded-full bg-industrial thinking-dot-3" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">PROCOLMAT IA está pensando y escribiendo...</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="shrink-0 bg-card border-t border-border px-4 py-3 flex gap-2.5">
        <label htmlFor="chat-input" className="sr-only">Escribe tu pregunta</label>
        <input id="chat-input" value={value} disabled={isThinking} onChange={(e) => setValue(e.target.value)} placeholder="Escribe tu pregunta sobre productos PROCOLMAT..." className="flex-1 min-w-0 h-11 px-3.5 text-sm bg-canvas border border-border rounded-lg focus:outline-none focus:border-industrial disabled:opacity-60" />
        <button type="submit" disabled={!value.trim() || isThinking} className="h-11 px-4 inline-flex items-center gap-2 text-sm font-semibold text-canvas bg-ink hover:bg-ink-soft disabled:opacity-40 rounded-lg">
          <span className="hidden sm:inline">Enviar</span> <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
};
