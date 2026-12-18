import { useEffect, useState, type FormEvent } from "react";
import { Globe, Mail, MapPin, MessageCircle, Plus, Save, X } from "lucide-react";

type Lead = { nombre: string; ciudad: string; telefono: string };
const KEY = "procolmat-lead";

interface Props {
  onReset: () => void;
  highlightForm: boolean;
  onClose?: () => void;
}

const LEGAL = {
  terminos:
    "Este asistente es un prototipo informativo. Las recomendaciones no reemplazan la asesoría técnica profesional ni constituyen una oferta comercial. Verifica siempre la ficha técnica del producto antes de ejecutar tu obra.",
  datos:
    "En cumplimiento de la Ley 1581 de 2012 (Habeas Data), los datos que registres (nombre, ciudad y teléfono) se usan únicamente para que un asesor de PROCOLMAT te contacte. Puedes solicitar su consulta, actualización o eliminación escribiendo a procolmat@gmail.com.",
};

export function ProcolmatSidebar({ onReset, highlightForm, onClose }: Props) {
  const [lead, setLead] = useState<Lead>({ nombre: "", ciudad: "", telefono: "" });
  const [saved, setSaved] = useState(false);
  const [modal, setModal] = useState<null | "terminos" | "datos">(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLead(JSON.parse(raw));
    } catch {}
  }, []);

  const save = (e: FormEvent) => {
    e.preventDefault();
    localStorage.setItem(KEY, JSON.stringify(lead));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const field = "w-full h-9 px-3 text-sm rounded-md bg-ink text-canvas placeholder:text-canvas/40 border border-canvas/15 focus:outline-none focus:border-industrial";

  return (
    <div className="h-full flex flex-col bg-ink text-canvas">
      <div className="p-4 flex items-center gap-2 border-b border-canvas/10">
        <button
          type="button"
          onClick={onReset}
          className="flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-md bg-industrial hover:bg-industrial-dark text-ink font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> Nueva conversación
        </button>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Cerrar menú" className="p-2 rounded-md hover:bg-canvas/10 lg:hidden">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 text-sm">
        <section
          id="datos-personales"
          className={`rounded-lg p-3.5 bg-ink-soft border transition-colors ${highlightForm ? "border-industrial ring-2 ring-industrial/40" : "border-canvas/10"}`}
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-industrial mb-1">Datos personales</h2>
          <p className="text-xs text-canvas/60 mb-3">Déjanos tus datos y un asesor te contactará.</p>
          <form onSubmit={save} className="space-y-2">
            <input aria-label="Nombre" placeholder="Nombre" required value={lead.nombre} onChange={(e) => setLead({ ...lead, nombre: e.target.value })} className={field} />
            <input aria-label="Ciudad" placeholder="Ciudad" required value={lead.ciudad} onChange={(e) => setLead({ ...lead, ciudad: e.target.value })} className={field} />
            <input aria-label="Teléfono" placeholder="Teléfono" type="tel" required value={lead.telefono} onChange={(e) => setLead({ ...lead, telefono: e.target.value })} className={field} />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-md border border-industrial text-industrial hover:bg-industrial hover:text-ink font-semibold text-xs transition-colors">
              <Save className="w-3.5 h-3.5" /> {saved ? "¡Datos guardados!" : "Guardar"}
            </button>
          </form>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-canvas/50">Contacto directo</h2>
          <a href="https://wa.me/573175152559" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-industrial">
            <MessageCircle className="w-4 h-4 text-industrial" /> +57 317 5152559
          </a>
          <a href="mailto:procolmat@gmail.com" className="flex items-center gap-2.5 hover:text-industrial">
            <Mail className="w-4 h-4 text-industrial" /> procolmat@gmail.com
          </a>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-canvas/50">Sitio web oficial</h2>
          <a href="https://procolmat.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-industrial">
            <Globe className="w-4 h-4 text-industrial" /> procolmat.com
          </a>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-canvas/50">Ubicación</h2>
          <p className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-industrial mt-0.5 shrink-0" />
            <span>Colombia<br /><span className="text-canvas/60 text-xs">Cobertura nacional</span></span>
          </p>
        </section>
      </div>

      <div className="p-4 border-t border-canvas/10 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-canvas/50">
        <button type="button" onClick={() => setModal("terminos")} className="hover:text-industrial underline underline-offset-2">Términos y Condiciones</button>
        <button type="button" onClick={() => setModal("datos")} className="hover:text-industrial underline underline-offset-2">Manejo de Datos (Habeas Data)</button>
      </div>

      {modal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70" onClick={() => setModal(null)}>
          <div className="max-w-md w-full rounded-lg bg-canvas text-ink p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold">{modal === "terminos" ? "Términos y Condiciones" : "Política de Manejo de Datos (Habeas Data)"}</h3>
            <p className="text-sm leading-relaxed">{LEGAL[modal]}</p>
            <button type="button" onClick={() => setModal(null)} className="px-4 h-9 rounded-md bg-ink text-canvas text-sm font-semibold">Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}
