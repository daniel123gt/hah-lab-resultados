/**
 * `status` es texto libre en la base de datos (no es un enum de Postgres),
 * por lo que el mapeo tolera variantes en español/inglés y cae en un estado
 * neutro —mostrando el valor original— si aparece algo desconocido.
 */
export type StateKey = "ready" | "progress" | "pending" | "void" | "neutral";

export interface StateMeta {
  key: StateKey;
  label: string;
}

const ALIASES: Record<string, { key: StateKey; label: string }> = {};

function register(key: StateKey, label: string, aliases: string[]) {
  for (const alias of aliases) ALIASES[alias] = { key, label };
}

register("ready", "Resultados listos", [
  "completed", "complete", "completado", "completada",
  "finished", "finalizado", "finalizada",
  "done", "delivered", "entregado", "entregada",
  "ready", "listo", "lista", "con_resultados",
  "validated", "validado", "validada",
  "closed", "cerrado", "cerrada",
]);

register("progress", "En proceso", [
  "in_process", "in_progress", "inprogress", "processing",
  "en_proceso", "procesando", "procesado", "procesada",
  "partial", "parcial", "parcialmente_entregado",
  "sampled", "muestra_tomada", "tomada", "tomado",
  "in_lab", "en_laboratorio", "laboratorio",
]);

register("pending", "Pendiente", [
  "pending", "pendiente",
  "created", "creado", "creada", "new", "nuevo", "nueva",
  "draft", "borrador",
  "scheduled", "programado", "programada",
  "requested", "solicitado", "solicitada", "por_tomar",
]);

register("void", "Anulada", [
  "cancelled", "canceled", "cancelado", "cancelada",
  "anulado", "anulada", "void", "voided",
  "rejected", "rechazado", "rechazada",
  "expired", "vencido", "vencida",
]);

/** minúsculas, sin acentos, separadores unificados a "_" */
function normalize(raw: string) {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

function prettify(raw: string) {
  const text = raw.replace(/[_-]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function resolveState(status?: string | null): StateMeta {
  if (status == null || status.trim() === "") {
    return { key: "neutral", label: "Sin estado" };
  }
  const hit = ALIASES[normalize(status)];
  return hit ? { key: hit.key, label: hit.label } : { key: "neutral", label: prettify(status) };
}

/**
 * Estado efectivo de una orden: si ya hay un documento de resultados
 * disponible, eso manda sobre lo que diga la columna `status`.
 */
export function resolveOrderState(
  status: string | null | undefined,
  hasAnyResult: boolean
): StateMeta {
  const base = resolveState(status);
  if (base.key === "void") return base;
  if (hasAnyResult && base.key !== "ready") {
    return { key: "ready", label: "Resultados listos" };
  }
  return base;
}

/* Clases literales para que Tailwind las detecte al escanear el código. */

export const badgeClasses: Record<StateKey, string> = {
  ready: "bg-state-ready-soft text-state-ready ring-state-ready-line/40",
  progress: "bg-state-progress-soft text-state-progress ring-state-progress-line/40",
  pending: "bg-state-pending-soft text-state-pending ring-state-pending-line/40",
  void: "bg-state-void-soft text-state-void ring-state-void-line/40",
  neutral: "bg-state-neutral-soft text-state-neutral ring-state-neutral-line/40",
};

export const accentClasses: Record<StateKey, string> = {
  ready: "bg-state-ready-line",
  progress: "bg-state-progress-line",
  pending: "bg-state-pending-line",
  void: "bg-state-void-line",
  neutral: "bg-state-neutral-line",
};

export const dotClasses: Record<StateKey, string> = {
  ready: "bg-state-ready",
  progress: "bg-state-progress",
  pending: "bg-state-pending-line",
  void: "bg-state-void",
  neutral: "bg-state-neutral-line",
};
