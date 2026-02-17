import { AlertCircle, FileText, FileDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { supabase } from "~/utils/supabase";

interface OrderItem {
  id: string;
  order_id?: string;
  lab_exam_order_id?: string;
  exam_code?: string;
  exam_name?: string;
  status?: string;
  price?: number;
  [key: string]: unknown;
}

interface LabExamOrderDetail {
  id: string;
  created_at: string;
  order_date?: string;
  physician_name?: string;
  status?: string;
  patient_id?: string;
  result_pdf_url?: string | null;
  result_date?: string | null;
  result_notes?: string | null;
  [key: string]: unknown;
}

export default function DetalleOrden() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<LabExamOrderDetail | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    async function fetchOrder() {
      setLoading(true);
      setNotFound(false);

      const { data: orderData, error: orderError } = await supabase
        .from("lab_exam_orders")
        .select("*")
        .eq("id", id)
        .single();

      if (orderError || !orderData) {
        setOrder(null);
        setNotFound(true);
        setLoading(false);
        return;
      }

      setOrder(orderData as LabExamOrderDetail);

      let { data: itemsData } = await supabase
        .from("lab_exam_order_items")
        .select("id, exam_code, exam_name, status, price, created_at")
        .eq("order_id", id)
        .order("created_at", { ascending: true });

      if (!itemsData?.length) {
        const res = await supabase
          .from("lab_exam_order_items")
          .select("id, exam_code, exam_name, status, price, created_at")
          .eq("lab_exam_order_id", id)
          .order("created_at", { ascending: true });
        itemsData = res.data;
      }

      setItems((itemsData as OrderItem[]) ?? []);
      setLoading(false);
    }

    fetchOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <span className="size-8 animate-spin rounded-full border-2 border-[#1F3666] border-t-transparent" />
          <span>Cargando orden...</span>
        </div>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="mb-3 size-12 text-destructive" />
          <p className="text-center font-medium">No encontrado</p>
          <p className="mt-1 text-center text-sm text-muted-foreground">
            La orden no existe o no tienes permiso para verla.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/mis-examenes">Volver a Mis exámenes</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const dateStr = order.order_date ?? order.created_at;
  const orderDate = dateStr
    ? new Date(dateStr).toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-[#1F3666]">
          Orden del {orderDate} ({order.id.slice(0, 8)})
        </h2>
        <Button asChild variant="outline" size="sm">
          <Link to="/mis-examenes">Volver a Mis exámenes</Link>
        </Button>
      </div>

      <Card className="border-[#1F3666]/10">
        <CardHeader>
          <CardTitle className="text-base">Datos de la orden</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="font-medium text-muted-foreground">Fecha:</span>{" "}
            {orderDate}
          </p>
          {order.physician_name != null && order.physician_name !== "" && (
            <p>
              <span className="font-medium text-muted-foreground">Médico:</span>{" "}
              {String(order.physician_name)}
            </p>
          )}
          {order.status != null && order.status !== "" && (
            <p>
              <span className="font-medium text-muted-foreground">Estado:</span>{" "}
              {String(order.status)}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-[#1F3666]/10">
        <CardHeader>
          <CardTitle className="text-base">Exámenes y resultados</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="size-4" />
              Sin ítems registrados en esta orden.
            </p>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3"
                >
                  <div>
                    <span className="font-medium">
                      {item.exam_name ?? `Examen ${item.id.slice(0, 8)}`}
                    </span>
                    {item.exam_code != null && item.exam_code !== "" && (
                      <span className="ml-2 text-sm text-muted-foreground">
                        ({item.exam_code})
                      </span>
                    )}
                  </div>
                  <div className="text-right text-sm">
                    
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {(order.result_pdf_url != null && order.result_pdf_url !== "") ? (
        <Card className="border-[#1F3666]/10">
          <CardHeader>
            <CardTitle className="text-base">Documento de resultados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(order.result_date != null && order.result_date !== "") && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Fecha del resultado:</span>{" "}
                {new Date(order.result_date).toLocaleDateString("es-PE", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            )}
            {(order.result_notes != null && order.result_notes !== "") && (
              <p className="text-sm text-muted-foreground">
                {String(order.result_notes)}
              </p>
            )}
            <a
              href={order.result_pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[#1F3666] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F3666]/90"
            >
              <FileDown className="size-4" />
              Ver documento de resultados
            </a>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-[#1F3666]/10">
          <CardContent className="py-6">
            <p className="text-sm text-muted-foreground">
              Aún no hay documento de resultados para esta orden.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
