import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ExternalLink,
  FileDown,
  FlaskConical,
  Hourglass,
  Info,
  ReceiptText,
  Stethoscope,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { EmptyState, ErrorState } from "~/components/states";
import { StatusBadge } from "~/components/status-badge";
import { buttonVariants } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { formatCurrency, formatDateLong, formatRelative } from "~/lib/format";
import { accentClasses, resolveOrderState } from "~/lib/status";
import { cn } from "~/lib/utils";
import { supabase } from "~/utils/supabase";

interface OrderItem {
  id: string;
  exam_code: string | null;
  exam_name: string | null;
  status: string | null;
  price: number | null;
  created_at: string | null;
  result_pdf_url: string | null;
  result_date: string | null;
  result_notes: string | null;
}

interface OrderDetail {
  id: string;
  created_at: string;
  order_date: string | null;
  physician_name: string | null;
  status: string | null;
  total_amount: number | null;
  observations: string | null;
  result_pdf_url: string | null;
  result_date: string | null;
  result_notes: string | null;
  patients: { name: string | null } | { name: string | null }[] | null;
  lab_exam_order_items: OrderItem[] | null;
}

const SELECT =
  "id, created_at, order_date, physician_name, status, total_amount, observations, " +
  "result_pdf_url, result_date, result_notes, patients(name), " +
  "lab_exam_order_items(id, exam_code, exam_name, status, price, created_at, " +
  "result_pdf_url, result_date, result_notes)";

function hasText(value: string | null | undefined): value is string {
  return value != null && value.trim() !== "";
}

export default function DetalleOrden() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailed(false);
    setNotFound(false);

    const { data, error } = await supabase
      .from("lab_exam_orders")
      .select(SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("[detalle] error cargando la orden", error);
      setOrder(null);
      setFailed(true);
    } else if (!data) {
      // Sin filas: la orden no existe o RLS no permite verla.
      setOrder(null);
      setNotFound(true);
    } else {
      setOrder(data as unknown as OrderDetail);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const view = useMemo(() => {
    if (!order) return null;
    const items = [...(order.lab_exam_order_items ?? [])].sort((a, b) =>
      (a.created_at ?? "").localeCompare(b.created_at ?? "")
    );
    const withResult = items.filter((item) => hasText(item.result_pdf_url)).length;
    const hasOrderReport = hasText(order.result_pdf_url);
    const total =
      order.total_amount ??
      (items.some((item) => item.price != null)
        ? items.reduce((sum, item) => sum + (item.price ?? 0), 0)
        : null);
    return {
      items,
      withResult,
      hasOrderReport,
      total,
      date: order.order_date ?? order.created_at,
      state: resolveOrderState(order.status, hasOrderReport || withResult > 0),
    };
  }, [order]);

  if (loading) return <DetalleSkeleton />;

  if (failed) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <BackLink />
        <ErrorState onRetry={() => void fetchOrder()} />
      </div>
    );
  }

  if (notFound || !order || !view) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <BackLink />
        <EmptyState
          icon={Info}
          title="No encontramos esta orden"
          description="Puede que el enlace esté incompleto o que la orden no pertenezca a tu cuenta."
        >
          <Link to="/mis-examenes" className={cn(buttonVariants({ variant: "default" }))}>
            <ArrowLeft className="size-4" />
            Ir a mis exámenes
          </Link>
        </EmptyState>
      </div>
    );
  }

  const relative = formatRelative(view.date);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <BackLink />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Orden de laboratorio
          </h1>
          <StatusBadge state={view.state.key} label={view.state.label} />
        </div>
        <p className="text-sm text-muted-foreground">
          Solicitada el {formatDateLong(view.date)}
          {relative && ` · ${relative}`}
        </p>
      </header>

      {/* Informe consolidado de toda la orden */}
      {view.hasOrderReport && (
        <section className="overflow-hidden rounded-xl border border-accent/40 bg-card shadow-sm">
          <div className="flex flex-col gap-4 bg-state-ready-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <FileDown aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-primary">
                  Informe completo de la orden
                </p>
                <p className="text-sm text-muted-foreground">
                  {hasText(order.result_date)
                    ? `Emitido el ${formatDateLong(order.result_date)}`
                    : "Documento con todos los exámenes de esta orden"}
                </p>
              </div>
            </div>
            <a
              href={order.result_pdf_url!}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ size: "lg" }), "shrink-0")}
            >
              Ver informe
              <ExternalLink aria-hidden className="size-4" />
            </a>
          </div>
          {hasText(order.result_notes) && (
            <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
              {order.result_notes}
            </p>
          )}
        </section>
      )}

      {/* Datos de la orden */}
      <section className="rounded-xl border border-primary/10 bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Datos de la orden
        </h2>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <DataPoint
            icon={CalendarDays}
            label="Fecha"
            value={formatDateLong(view.date)}
          />
          <DataPoint
            icon={Stethoscope}
            label="Médico"
            value={hasText(order.physician_name) ? order.physician_name : "No registrado"}
          />
          <DataPoint
            icon={FlaskConical}
            label="Exámenes"
            value={String(view.items.length)}
          />
          <DataPoint
            icon={ReceiptText}
            label="Total"
            value={formatCurrency(view.total) ?? "—"}
          />
        </dl>
        {hasText(order.observations) && (
          <div className="mt-4 rounded-lg bg-muted/60 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Observaciones
            </p>
            <p className="mt-1 text-sm text-foreground">{order.observations}</p>
          </div>
        )}
      </section>

      {/* Exámenes y sus resultados individuales */}
      <section className="overflow-hidden rounded-xl border border-primary/10 bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Exámenes
          </h2>
          {view.items.length > 0 && (
            <p className="text-xs font-medium text-muted-foreground">
              {view.withResult} de {view.items.length} con resultado
            </p>
          )}
        </div>

        {view.items.length === 0 ? (
          <p className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground">
            <FlaskConical aria-hidden className="size-4 shrink-0" />
            Esta orden todavía no tiene exámenes registrados.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {view.items.map((item) => {
              const ready = hasText(item.result_pdf_url);
              const state = resolveOrderState(item.status, ready);
              // A nivel de examen la etiqueta corta lee mejor que la de la orden.
              const label = state.key === "ready" ? "Listo" : state.label;
              const price = formatCurrency(item.price);
              return (
                <li
                  key={item.id}
                  className="relative flex flex-col gap-3 py-4 pl-5 pr-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-0 left-0 w-1.5",
                      accentClasses[state.key]
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="font-semibold text-foreground">
                        {hasText(item.exam_name) ? item.exam_name : "Examen sin nombre"}
                      </p>
                      <StatusBadge size="sm" state={state.key} label={label} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
                      {hasText(item.exam_code) && (
                        <span className="font-mono text-xs uppercase">
                          {item.exam_code}
                        </span>
                      )}
                      {hasText(item.exam_code) && price && <span aria-hidden>·</span>}
                      {price && <span>{price}</span>}
                      {ready && hasText(item.result_date) && (
                        <>
                          <span aria-hidden>·</span>
                          <span>Emitido el {formatDateLong(item.result_date)}</span>
                        </>
                      )}
                    </p>
                    {hasText(item.result_notes) && (
                      <p className="mt-2 rounded-md bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
                        {item.result_notes}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 sm:pl-4">
                    {ready ? (
                      <a
                        href={item.result_pdf_url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ver resultado de ${item.exam_name ?? "el examen"}`}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                      >
                        <FileDown aria-hidden className="size-4" />
                        Ver resultado
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Hourglass aria-hidden className="size-3.5" />
                        Resultado pendiente
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="flex items-start gap-2 rounded-lg bg-primary/5 px-4 py-3 text-xs text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        Los resultados de laboratorio deben ser interpretados por tu médico
        tratante. Si tienes dudas, comunícate con Health at Home.
      </p>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/mis-examenes"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <ChevronLeft aria-hidden className="size-4" />
      Volver a mis exámenes
    </Link>
  );
}

function DataPoint({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <Icon aria-hidden className="size-3.5" />
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold text-foreground">{value}</dd>
    </div>
  );
}

function DetalleSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5" aria-busy>
      <span className="sr-only">Cargando la orden…</span>
      <Skeleton className="h-4 w-40" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="h-36 rounded-xl" />
      <div className="space-y-px overflow-hidden rounded-xl border border-primary/10 bg-card">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between gap-4 p-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-52" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-8 w-32 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
