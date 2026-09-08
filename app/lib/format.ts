const LOCALE = "es-PE";

function toDate(value?: string | null): Date | null {
  if (value == null || value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "12 feb 2026" */
export function formatDateShort(value?: string | null): string {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleDateString(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** "12 de febrero de 2026" */
export function formatDateLong(value?: string | null): string {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Partes para el chip de calendario: { day: "12", month: "FEB", year: "2026" } */
export function formatDateParts(value?: string | null) {
  const date = toDate(value);
  if (!date) return { day: "—", month: "", year: "" };
  return {
    day: date.toLocaleDateString(LOCALE, { day: "2-digit" }),
    month: date
      .toLocaleDateString(LOCALE, { month: "short" })
      .replace(".", "")
      .toUpperCase(),
    year: date.toLocaleDateString(LOCALE, { year: "numeric" }),
  };
}

/** "hoy", "ayer", "hace 5 días", "hace 3 meses" */
export function formatRelative(value?: string | null): string | null {
  const date = toDate(value);
  if (!date) return null;
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days < 0) return null;
  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 30) return `hace ${days} días`;
  const months = Math.floor(days / 30);
  if (months < 12) return `hace ${months} ${months === 1 ? "mes" : "meses"}`;
  const years = Math.floor(months / 12);
  return `hace ${years} ${years === 1 ? "año" : "años"}`;
}

/** "S/ 45.00" */
export function formatCurrency(value?: number | null): string | null {
  if (value == null || Number.isNaN(value)) return null;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatYear(value?: string | null): string {
  const date = toDate(value);
  return date ? String(date.getFullYear()) : "Sin fecha";
}
