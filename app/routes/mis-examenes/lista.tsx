import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { supabase } from "~/utils/supabase";

interface LabExamOrder {
  id: string;
  created_at: string;
  order_date?: string;
  physician_name?: string;
  status?: string;
  [key: string]: unknown;
}

export default function ListaExamenes() {
  const [orders, setOrders] = useState<LabExamOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      const { data, error } = await supabase
        .from("lab_exam_orders")
        .select("id, created_at, order_date, physician_name, status")
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        setOrders([]);
      } else {
        setOrders((data as LabExamOrder[]) ?? []);
      }
      setLoading(false);
    }
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <span className="size-8 animate-spin rounded-full border-2 border-[#1F3666] border-t-transparent" />
          <span>Cargando órdenes...</span>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <Card className="border-[#73CBCF]/30 bg-card">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="mb-3 size-12 text-muted-foreground" />
          <p className="text-center text-muted-foreground">
            Aún no tienes órdenes de exámenes registradas.
          </p>
          <p className="mt-1 text-center text-sm text-muted-foreground">
            Cuando tengas resultados, aparecerán aquí.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-[#1F3666]">Mis exámenes</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {orders.map((order) => {
          const dateStr = order.order_date ?? order.created_at;
          const date = dateStr
            ? new Date(dateStr).toLocaleDateString("es-PE", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "—";
          const title =
            order.order_date != null && order.order_date !== ""
              ? `Orden del ${date}`
              : `Orden ${order.id.slice(0, 8)}`;
          return (
            <li key={order.id}>
              <Link to={`/mis-examenes/${order.id}`}>
                <Card className="transition-shadow hover:shadow-md border-[#1F3666]/10">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{title}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-sm text-muted-foreground">
                      Fecha: {date}
                      {order.physician_name != null && order.physician_name !== "" && (
                        <> · {String(order.physician_name)}</>
                      )}
                      {order.status != null && order.status !== "" && (
                        <> · {String(order.status)}</>
                      )}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
