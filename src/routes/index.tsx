import { useRef, useState } from "react";
import { Menu } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { ProcolmatChat, type UIMessage } from "@/components/ProcolmatChat";
import { ProcolmatSidebar } from "@/components/ProcolmatSidebar";
import { responder } from "@/engine/procolmatPolicy";

function getTimeLabel(): string {
  return new Date().toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

const TITLE = "PROCOLMAT — Asistente virtual de materiales";
const DESC = "Asesoría técnica sobre pegantes, estucos e impermeabilizantes de PROCOLMAT, fabricante colombiano de acabados para la construcción.";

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
  const [isThinking, setIsThinking] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const timer = useRef<number | null>(null);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || isThinking) return;
    const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMessages((p) => [...p, { id: `u-${id()}`, sender: "user", text: t, timestamp: getTimeLabel() }]);
    setIsThinking(true);
    timer.current = window.setTimeout(() => {
      const r = responder(t);
      setMessages((p) => [...p, { ...r, id: `b-${id()}`, timestamp: getTimeLabel() }]);
      setIsThinking(false);
      timer.current = null;
    }, 1000);
  };

  const reset = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setIsThinking(false);
    setMessages([]);
    setDrawer(false);
  };

  const highlightForm = () => {
    setDrawer(true);
    setHighlight(true);
    setTimeout(() => document.getElementById("datos-personales")?.scrollIntoView({ behavior: "smooth" }), 50);
    setTimeout(() => setHighlight(false), 3000);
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
        <ProcolmatChat messages={messages} isThinking={isThinking} onSendMessage={send} onHighlightForm={highlightForm} />
      </div>
    </div>
  );
}
