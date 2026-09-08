import {
  ChevronRight,
  ClipboardList,
  FileCheck2,
  FlaskConical,
  Stethoscope,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { EmptyState, ErrorState } from "~/components/states";
import { StatusBadge } from "~/components/status-badge";
import { Skeleton } from "~/components/ui/skeleton";
import {
  formatDateParts,
  formatDateShort,
  formatRelative,
  formatYear,
} from "~/lib/format";
import { accentClasses, resolveOrderState } from "~/lib/status";
import { cn } from "~/lib/utils";
import { useAuthStore } from "~/stores/auth";
import { supabase } from "~/utils/supabase";

interface OrderItemSummary {
  id: string;
  status: string | null;
  result_pdf_url: string | null;
}

interface OrderRow {
  id: string;
  created_at: string;
  order_date: string | null;
  physician_name: string | null;
  status: string | null;
  result_pdf_url: string | null;
  patients: { name: string | null } | { name: string | null }[] | null;
  lab_exam_order_items: OrderItemSummary[] | null;
}

const SELECT =
  "id, created_at, order_date, physician_name, status, result_pdf_url, " +
  "patients(name), lab_exam_order_items(id, status, result_pdf_url)";

type Filter = "todas" | "listos" | "pendientes";

const FILTER_LABELS: Record<Filter, string> = {
  todas: "Todas",
  listos: "Con resultados",
  pendientes: "En trámite",
};

function firstName(value: string | null | undefined) {
  if (!value) return null;
  const [name] = value.trim().split(/\s+/);
  return name ?? null;
}

function patientName(patients: OrderRow["patients"]) {
  if (!patients) return null;
  return Array.isArray(patients) ? (patients[0]?.name ?? null) : patients.name;
}

export default function ListaExamenes() {
  const user = useAuthStore((s) => s.user);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("todas");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const { data, error } = await supabase
      .from("lab_exam_orders")
      .select(SELECT)
      .order("order_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[lista] error cargando órdenes", error);
      setOrders([]);
      setFailed(true);
    } else {
      setOrders((data as unknown as OrderRow[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const rows = useMemo(
    () =>
      orders.map((order) => {
        const items = order.lab_exam_order_items ?? [];
        const withResult = items.filter(
          (item) => item.result_pdf_url != null && item.result_pdf_url !== ""
        ).length;
        const hasOrderReport =
          order.result_pdf_url != null && order.result_pdf_url !== "";
        const hasAnyResult = hasOrderReport || withResult > 0;
        return {
          order,
          examCount: items.length,
          withResult,
          hasOrderReport,
          hasAnyResult,
          state: resolveOrderState(order.status, hasAnyResult),
          date: order.order_date ?? order.created_at,
        };
      }),
    [orders]
  );

  const counts = useMemo(
    () => ({
      todas: rows.length,
      listos: rows.filter((r) => r.hasAnyResult).length,
      pendientes: rows.filter((r) => !r.hasAnyResult && r.state.key !== "void")
        .length,
    }),
    [rows]
  );

  const visible = useMemo(() => {
    if (filter === "listos") return rows.filter((r) => r.hasAnyResult);
    if (filter === "pendientes")
      return rows.filter((r) => !r.hasAnyResult && r.state.key !== "void");
    return rows;
  }, [rows, filter]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof visible>();
    for (const row of visible) {
      const year = formatYear(row.date);
      const bucket = map.get(year);
      if (bucket) bucket.push(row);
      else map.set(year, [row]);
    }
    return [...map.entries()];
  }, [visible]);

  const greeting = useMemo(() => {
    const fromOrder = patientName(orders[0]?.patients ?? null);
    const meta = user?.user_metadata as Record<string, unknown> | undefined;
    const fromSession =
      (meta?.name as string | undefined) ??
      (meta?.full_name as string | undefined) ??
      (meta?.patient_name as string | undefined);
    return firstName(fromOrder ?? fromSession ?? null);
  }, [orders, user]);

  if (loading) return <ListaSkeleton />;
  if (failed) return <ErrorState onRetry={() => void fetchOrders()} />;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          {greeting ? `Hola, ${greeting}` : "Mis exámenes"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {counts.todas === 0
            ? "Aquí verás tus órdenes de laboratorio y sus resultados."
            : counts.listos > 0
              ? `Tienes ${counts.listos} ${counts.listos === 1 ? "orden" : "órdenes"} con resultados disponibles.`
              : "Tus órdenes están en trámite. Te avisaremos cuando haya resultados."}
        </p>
      </header>

      {counts.todas > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <StatTile
            icon={ClipboardList}
            label="Órdenes"
            value={counts.todas}
            tone="primary"
          />
          <StatTile
            icon={FileCheck2}
            label="Con resultados"
            value={counts.listos}
            tone="ready"
          />
          <StatTile
            icon={FlaskConical}
            label="En trámite"
            value={counts.pendientes}
            tone="muted"
          />
        </div>
      )}

      {counts.todas === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="Aún no tienes órdenes registradas"
          description="Cuando tu médico registre una orden de laboratorio, aparecerá en esta sección junto con sus resultados."
        />
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Filtrar órdenes"
            className="flex flex-wrap gap-2"
          >
            {(Object.keys(FILTER_LABELS) as Filter[]).map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-primary/15 bg-card text-primary hover:border-primary/40 hover:bg-accent/10"
                  )}
                >
                  {FILTER_LABELS[key]}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-xs font-semibold",
                      active ? "bg-white/20" : "bg-primary/10"
                    )}
                  >
                    {counts[key]}
                  </span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="Sin órdenes en este filtro"
              description="Prueba con otro filtro para ver el resto de tus órdenes."
            />
          ) : (
            <div className="space-y-6">
              {groups.map(([year, rowsOfYear]) => (
                <section key={year} className="space-y-2">
                  {groups.length > 1 && (
                    <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {year}
                    </h2>
                  )}
                  <ul className="divide-y divide-border overflow-hidden rounded-xl border border-primary/10 bg-card shadow-sm">
                    {rowsOfYear.map((row) => {
                      const { day, month } = formatDateParts(row.date);
                      const relative = formatRelative(row.date);
                      return (
                        <li key={row.order.id}>
                          <Link
                            to={`/mis-examenes/${row.order.id}`}
                            aria-label={`Orden del ${formatDateShort(row.date)} — ${row.state.label}`}
                            className="group relative flex items-center gap-4 py-4 pl-5 pr-4 transition-colors hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                          >
                            <span
                              aria-hidden
                              className={cn(
                                "absolute inset-y-0 left-0 w-1.5",
                                accentClasses[row.state.key]
                              )}
                            />
                            <span
                              aria-hidden
                              className="flex size-14 shrink-0 flex-col items-center justify-center rounded-lg border border-primary/10 bg-soft-blue"
                            >
                              <span className="text-xl font-bold leading-none text-primary">
                                {day}
                              </span>
                              <span className="mt-0.5 text-[10px] font-semibold tracking-widest text-secondary">
                                {month}
                              </span>
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="font-semibold text-primary">
                                  Orden de laboratorio
                                </p>
                                <StatusBadge
                                  size="sm"
                                  state={row.state.key}
                                  label={row.state.label}
                                />
                              </div>

                              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
                                <span>
                                  {row.examCount === 0
                                    ? "Sin exámenes"
                                    : `${row.examCount} ${row.examCount === 1 ? "examen" : "exámenes"}`}
                                </span>
                                {relative && (
                                  <>
                                    <span aria-hidden>·</span>
                                    <span>{relative}</span>
                                  </>
                                )}
                                {row.order.physician_name && (
                                  <>
                                    <span aria-hidden>·</span>
                                    <span className="inline-flex min-w-0 items-center gap-1">
                                      <Stethoscope
                                        aria-hidden
                                        className="size-3.5 shrink-0"
                                      />
                                      <span className="truncate">
                                        {row.order.physician_name}
                                      </span>
                                    </span>
                                  </>
                                )}
                              </p>

                              {row.hasAnyResult && (
                                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-state-ready">
                                  <FileCheck2 aria-hidden className="size-3.5" />
                                  {row.hasOrderReport && row.withResult === 0
                                    ? "Informe de la orden disponible"
                                    : `${row.withResult} de ${row.examCount} resultados disponibles`}
                                </p>
                              )}
                            </div>

                            <ChevronRight
                              aria-hidden
                              className="size-5 shrink-0 text-primary/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof ClipboardList;
  label: string;
  value: number;
  tone: "primary" | "ready" | "muted";
}) {
  const tones = {
    primary: "text-primary bg-primary/10",
    ready: "text-state-ready bg-state-ready-soft",
    muted: "text-secondary bg-secondary/10",
  } as const;
  return (
    <div className="rounded-xl border border-primary/10 bg-card p-3 shadow-sm sm:p-4">
      <span
        className={cn(
          "mb-2 inline-flex size-8 items-center justify-center rounded-lg",
          tones[tone]
        )}
      >
        <Icon aria-hidden className="size-4" />
      </span>
      <p className="text-2xl font-bold leading-none text-primary">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{label}</p>
    </div>
  );
}

function ListaSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6" aria-busy>
      <span className="sr-only">Cargando tus órdenes…</span>
      <div className="space-y-2">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-9 w-32 rounded-full" />
        ))}
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-primary/10 bg-card">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <Skeleton className="size-14 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-64" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
