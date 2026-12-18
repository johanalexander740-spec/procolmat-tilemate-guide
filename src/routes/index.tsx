import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Menu } from "lucide-react";
import { ProcolmatChat, type UIMessage } from "@/components/ProcolmatChat";
import { ProcolmatSidebar } from "@/components/ProcolmatSidebar";
import { responder } from "@/engine/procolmatPolicy";
import { askAssistant } from "@/lib/assistant.functions";
import type { AssistantInput, AssistantResult } from "@/lib/assistant.types";
import { hasStructuralRisk, STRUCTURAL_MESSAGE } from "@/lib/openrouterPolicy";

function getTimeLabel(): string {
  return new Date().toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

const SESSION_KEY = "procolmat-chat-session";
const SESSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TITLE = "PROCOLMAT — Asistente virtual de materiales";
const DESC = "Asesoría técnica sobre pegantes, estucos e impermeabilizantes de PROCOLMAT, fabricante colombiano de acabados para la construcción.";

interface MutationVariables {
  input: AssistantInput;
  generation: number;
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

function App() {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const sessionId = useRef<string | null>(null);
  const generation = useRef(0);
  const ask = useServerFn(askAssistant);

  const getSessionId = (): string => {
    if (sessionId.current) return sessionId.current;

    let stored: string | null = null;
    try {
      stored = window.sessionStorage.getItem(SESSION_KEY);
    } catch {
      // The in-memory identifier still isolates this open conversation.
    }
    const id = stored && SESSION_ID_PATTERN.test(stored) ? stored : window.crypto.randomUUID();
    sessionId.current = id;
    try {
      window.sessionStorage.setItem(SESSION_KEY, id);
    } catch {
      // Storage can be unavailable without affecting the current conversation.
    }
    return id;
  };

  const mutation = useMutation({
    mutationFn: (variables: MutationVariables) => ask({ data: variables.input }),
    onSuccess: (result: AssistantResult, variables) => {
      if (variables.generation !== generation.current) return;
      const message: UIMessage = {
        ...result.reply,
        id: window.crypto.randomUUID(),
        timestamp: getTimeLabel(),
        origin: result.origin,
        ...(result.model ? { model: result.model } : {}),
        ...(result.notice ? { notice: result.notice } : {}),
      };
      setMessages((current) => [...current, message]);
    },
    onError: (_error, variables) => {
      if (variables.generation !== generation.current) return;
      const latest = variables.input.messages.at(-1);
      const localReply = latest && hasStructuralRisk(latest.text)
        ? { sender: "bot" as const, text: STRUCTURAL_MESSAGE }
        : responder(latest?.text ?? "");
      setMessages((current) => [
        ...current,
        {
          ...localReply,
          id: window.crypto.randomUUID(),
          timestamp: getTimeLabel(),
          origin: "local",
          notice: "No se pudo completar la consulta al servidor; se usó el catálogo local.",
        },
      ]);
    },
  });

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || mutation.isPending) return;

    const userMessage: UIMessage = {
      id: window.crypto.randomUUID(),
      sender: "user",
      text: trimmed,
      timestamp: getTimeLabel(),
    };
    const history = [...messages, userMessage].slice(-12).map((message) => ({
      sender: message.sender,
      text: message.text,
    }));

    setMessages((current) => [...current, userMessage]);
    mutation.mutate({
      input: { sessionId: getSessionId(), messages: history },
      generation: generation.current,
    });
  };

  const reset = () => {
    generation.current += 1;
    mutation.reset();
    const id = window.crypto.randomUUID();
    sessionId.current = id;
    try {
      window.sessionStorage.setItem(SESSION_KEY, id);
    } catch {
      // The new in-memory identifier is sufficient for this open conversation.
    }
    setMessages([]);
    setDrawer(false);
  };

  const highlightForm = () => {
    setDrawer(true);
    setHighlight(true);
    window.setTimeout(() => document.getElementById("datos-personales")?.scrollIntoView({ behavior: "smooth" }), 50);
    window.setTimeout(() => setHighlight(false), 3000);
  };

  return (
    <div className="h-screen flex bg-canvas text-ink overflow-hidden">
      <aside className="hidden lg:block w-[280px] shrink-0">
        <ProcolmatSidebar onReset={reset} highlightForm={highlight} />
      </aside>

      {drawer && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-[280px] max-w-[85vw] h-full shadow-xl">
            <ProcolmatSidebar onReset={reset} highlightForm={highlight} onClose={() => setDrawer(false)} />
          </div>
          <button type="button" aria-label="Cerrar menú" className="flex-1 bg-ink/50" onClick={() => setDrawer(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden shrink-0 h-14 flex items-center gap-3 px-4 bg-ink text-canvas">
          <button type="button" aria-label="Abrir menú" onClick={() => setDrawer(true)} className="p-1.5 rounded-md hover:bg-canvas/10">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display font-bold tracking-tight">PROCOLMAT</span>
        </header>
        <ProcolmatChat messages={messages} isThinking={mutation.isPending} onSendMessage={send} onHighlightForm={highlightForm} />
      </div>
    </div>
  );
}
