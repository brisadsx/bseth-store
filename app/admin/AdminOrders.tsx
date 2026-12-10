"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type OrderItem = {
  id: string;
  pedido_id: string;
  producto_id: string;
  nombre: string;
  color: string;
  cantidad: number;
  precio_unitario: number;
};

type Notification = {
  pedido_id: string;
  tipo: "cliente" | "admin";
  status: "pending" | "sending" | "sent" | "failed";
  attempts: number;
  last_error: string | null;
  sent_at: string | null;
  updated_at: string;
};

type Order = {
  id: string;
  payment_id: string | null;
  status: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  delivery_method: string;
  shipping_zone: string | null;
  shipping_cost: number;
  subtotal: number;
  discount: number;
  total: number;
  created_at: string;
  payment_method: string | null;
  shipping_street: string | null;
  shipping_city: string | null;
  shipping_postal_code: string | null;
  shipping_province: string | null;
  items: OrderItem[];
  notifications: Notification[];
};

type Filter = "all" | "awaiting_transfer" | "awaiting_cash_payment" | "under_review" | "approved" | "cancelled";

const currency = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

function formatPrice(value: number) {
  return currency.format(Number(value) || 0);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function orderNumber(id: string) {
  return `BSETH-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function paymentLabel(method: string | null) {
  if (method === "mercadopago") return "Mercado Pago";
  if (method === "transfer") return "Transferencia";
  if (method === "cash") return "Efectivo";
  return "Sin especificar";
}

function statusLabel(status: string) {
  if (status === "awaiting_transfer") return "Pendiente de transferencia";
  if (status === "awaiting_cash_payment") return "Pendiente de pago en efectivo";
  if (status === "under_review") return "En revisión";
  if (status === "approved") return "Aprobado";
  if (status === "pending") return "Pendiente";
  if (status === "rejected") return "Rechazado";
  if (status === "cancelled") return "Cancelado";
  return status;
}

function notificationLabel(status: Notification["status"]) {
  if (status === "sent") return "Enviado";
  if (status === "sending") return "En proceso";
  if (status === "failed") return "Fallido";
  return "Pendiente";
}

/* ---------- Solo diseño: estilos de apoyo ---------- */

function statusStyle(status: string) {
  if (status === "approved") return { badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" };
  if (status === "under_review") return { badge: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-sky-500" };
  if (status === "awaiting_transfer" || status === "awaiting_cash_payment" || status === "pending")
    return { badge: "bg-[#FFF8D6] text-[#7a6500] ring-[#FFEE8C]", dot: "bg-[#e6c800]" };
  if (status === "cancelled" || status === "rejected") return { badge: "bg-red-50 text-red-800 ring-red-200", dot: "bg-red-500" };
  return { badge: "bg-[#f3efe6] text-[#5b5b5d] ring-[#e5dfd5]", dot: "bg-[#979797]" };
}

function notificationDot(status: Notification["status"]) {
  if (status === "sent") return "bg-emerald-500";
  if (status === "failed") return "bg-red-500";
  if (status === "sending") return "bg-sky-500";
  return "bg-[#c9c2b4]";
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e1e1e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffbf0]";

const btnBase = `inline-flex items-center justify-center rounded-[10px] px-5 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const btnPrimary = `${btnBase} bg-[#FFEE8C] font-medium text-[#1e1e1e] hover:brightness-95`;
const btnSecondary = `${btnBase} border border-[#d5d5d5] bg-white text-[#3d3d3f] hover:border-[#979797]`;
const btnDanger = `${btnBase} border border-red-200 bg-white text-red-700 hover:bg-red-50`;

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  
  const fetchOrders = useCallback(async (): Promise<Order[]> => {
    const response = await fetch("/api/admin/orders", {
      method: "GET",
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No se pudieron cargar los pedidos.");
    }

    return Array.isArray(data.orders) ? data.orders : [];
  }, []);

  const loadOrders = useCallback(async (background = false) => {
    if (background) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const nextOrders = await fetchOrders();
      setOrders(nextOrders);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al cargar los pedidos."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchOrders]);

  useEffect(() => {
    let cancelled = false;

    fetchOrders()
      .then((nextOrders) => {
        if (!cancelled) {
          setOrders(nextOrders);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Ocurrió un error al cargar los pedidos."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchOrders]);


  async function confirmTransfer(order: Order) {
    const confirmed = window.confirm(
      `¿Confirmás que recibiste el pago de ${formatPrice(order.total)} del pedido ${orderNumber(order.id)}? Esta acción descontará el stock.`
    );

    if (!confirmed) return;

    setConfirmingId(order.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/transfers/${order.id}/confirm`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "No se pudo confirmar la transferencia."
        );
      }

      if (data.email_error) {
        setSuccess(
          `El pedido ${orderNumber(order.id)} quedó confirmado, pero hubo un problema con al menos uno de los correos. Revisá las notificaciones del pedido.`
        );
      } else {
        setSuccess(
          data.duplicate
            ? `El pedido ${orderNumber(order.id)} ya estaba confirmado. No se volvió a descontar stock.`
            : `Transferencia de ${orderNumber(order.id)} confirmada y correos procesados correctamente.`
        );
      }

      await loadOrders(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al confirmar la transferencia."
      );
    } finally {
      setConfirmingId(null);
    }
  }

  async function confirmCashPayment(order: Order) {
    const confirmed = window.confirm(
      `¿Confirmás que recibiste ${formatPrice(order.total)} en efectivo del pedido ${orderNumber(order.id)}? Esta acción descontará el stock.`
    );

    if (!confirmed) return;

    setConfirmingId(order.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/cash/${order.id}/confirm`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo confirmar el cobro en efectivo.");
      }

      if (data.email_error) {
        setSuccess(
          `El cobro del pedido ${orderNumber(order.id)} quedó confirmado, pero hubo un problema con al menos uno de los correos. Revisá las notificaciones.`
        );
      } else {
        setSuccess(
          data.duplicate
            ? `El pedido ${orderNumber(order.id)} ya estaba confirmado. No se volvió a descontar stock.`
            : `Cobro en efectivo de ${orderNumber(order.id)} confirmado. Stock actualizado y correos procesados.`
        );
      }

      await loadOrders(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al confirmar el cobro en efectivo."
      );
    } finally {
      setConfirmingId(null);
    }
  }

  async function cancelCashOrder(order: Order) {
    const confirmed = window.confirm(
      `¿Querés cancelar el pedido ${orderNumber(order.id)}? No se descontará ni modificará el stock.`
    );

    if (!confirmed) return;

    setUpdatingId(order.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/cash/${order.id}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "cancelled" }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo cancelar el pedido.");
      }

      setSuccess(
        data.duplicate
          ? `El pedido ${orderNumber(order.id)} ya estaba cancelado.`
          : `El pedido ${orderNumber(order.id)} fue cancelado. No se modificó el stock.`
      );

      await loadOrders(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al cancelar el pedido."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function updateTransferStatus(
    order: Order,
    status: "under_review" | "cancelled"
  ) {
    const nextLabel = status === "under_review" ? "poner en revisión" : "cancelar";

    const confirmed = window.confirm(
      status === "cancelled"
        ? `¿Querés cancelar el pedido ${orderNumber(order.id)}? Esta acción no descuenta ni devuelve stock y no se puede deshacer desde el panel.`
        : `¿Querés marcar el pedido ${orderNumber(order.id)} como en revisión? Todavía no se confirmará el pago ni se descontará stock.`
    );

    if (!confirmed) return;

    setUpdatingId(order.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/transfers/${order.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `No se pudo ${nextLabel} el pedido.`);
      }

      setSuccess(
        data.duplicate
          ? `El pedido ${orderNumber(order.id)} ya estaba ${status === "under_review" ? "en revisión" : "cancelado"}.`
          : status === "under_review"
            ? `El pedido ${orderNumber(order.id)} quedó en revisión. Todavía no se descontó stock ni se enviaron correos de confirmación.`
            : `El pedido ${orderNumber(order.id)} fue cancelado. No se modificó el stock.`
      );

      await loadOrders(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al actualizar el estado del pedido."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;

    if (filter === "awaiting_transfer") {
      return orders.filter(
        (order) =>
          order.payment_method === "transfer" &&
          order.status === "awaiting_transfer"
      );
    }

    if (filter === "awaiting_cash_payment") {
      return orders.filter(
        (order) =>
          order.payment_method === "cash" &&
          order.status === "awaiting_cash_payment"
      );
    }

    if (filter === "under_review") {
      return orders.filter(
        (order) =>
          order.payment_method === "transfer" &&
          order.status === "under_review"
      );
    }

    if (filter === "cancelled") {
      return orders.filter((order) => order.status === "cancelled");
    }

    return orders.filter((order) => order.status === "approved");
  }, [orders, filter]);

  const pendingTransfers = orders.filter(
    (order) =>
      order.payment_method === "transfer" &&
      order.status === "awaiting_transfer"
  ).length;

  const pendingCashOrders = orders.filter(
    (order) =>
      order.payment_method === "cash" &&
      order.status === "awaiting_cash_payment"
  ).length;

  const reviewTransfers = orders.filter(
    (order) =>
      order.payment_method === "transfer" &&
      order.status === "under_review"
  ).length;

  const approvedOrders = orders.filter(
    (order) => order.status === "approved"
  ).length;

  const cancelledOrders = orders.filter(
    (order) => order.status === "cancelled"
  ).length;

  const filterOptions: { value: Filter; label: string; count: number; attention?: boolean }[] = [
    { value: "all", label: "Todos", count: orders.length },
    { value: "awaiting_transfer", label: "Transferencias pendientes", count: pendingTransfers, attention: true },
    { value: "awaiting_cash_payment", label: "Efectivo pendiente", count: pendingCashOrders, attention: true },
    { value: "under_review", label: "En revisión", count: reviewTransfers },
    { value: "approved", label: "Aprobados", count: approvedOrders },
    { value: "cancelled", label: "Cancelados", count: cancelledOrders },
  ];

  const busy = confirmingId !== null || updatingId !== null;

  return (
    <section className="mt-12">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mt-2 text-3xl font-light tracking-tight text-[#1e1e1e]">
            Pedidos
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders(true)}
          disabled={loading || refreshing}
          className={`${btnSecondary} w-fit`}
        >
          {refreshing && <Spinner />}
          {refreshing ? "Actualizando..." : "Actualizar pedidos"}
        </button>
      </div>

      {/* Filtros con contadores */}
      <div
        role="group"
        aria-label="Filtrar pedidos"
        className="-mx-1 mt-8 flex gap-2 overflow-x-auto px-1 pb-2 sm:flex-wrap sm:overflow-visible"
      >
        {filterOptions.map(({ value, label, count, attention }) => {
          const active = filter === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={active}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${focusRing} ${
                active
                  ? "border-[#1e1e1e] bg-[#1e1e1e] text-[#fffbf0]"
                  : "border-[#e5dfd5] bg-white text-[#5b5b5d] hover:border-[#979797]"
              }`}
            >
              {label}
              <span
                className={`min-w-[1.5rem] rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums ${
                  active
                    ? "bg-white/15 text-[#fffbf0]"
                    : attention && count > 0
                      ? "bg-[#FFEE8C] text-[#1e1e1e]"
                      : "bg-[#f3efe6] text-[#756a6a]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mensajes */}
      {error && (
        <p
          role="alert"
          className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-6 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
          {success}
        </p>
      )}

      {/* Listado */}
      {loading ? (
        <div className="mt-6 space-y-4" aria-busy="true" aria-live="polite">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-[#e5dfd5] bg-white p-6">
              <div className="h-3 w-24 rounded bg-[#f3efe6]" />
              <div className="mt-4 h-5 w-48 rounded bg-[#f3efe6]" />
              <div className="mt-6 h-16 rounded bg-[#f8f5ee]" />
            </div>
          ))}
          <span className="sr-only">Cargando pedidos...</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d5d5d5] px-6 py-16 text-center">
          <p className="text-lg font-light text-[#5b5b5d]">
            No hay pedidos en esta categoría.
          </p>
          <p className="mt-2 text-sm text-[#979797]">
            Cuando se registren nuevas compras, aparecerán acá.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {filteredOrders.map((order) => {
            const isActionableTransfer =
              order.payment_method === "transfer" &&
              (order.status === "awaiting_transfer" ||
                order.status === "under_review");

            const isActionableCash =
              order.payment_method === "cash" &&
              order.status === "awaiting_cash_payment";

            const st = statusStyle(order.status);

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white"
              >
                {/* Cabecera del pedido */}
                <header className="flex flex-col gap-4 border-b border-[#efeadf] px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-sm font-medium tabular-nums text-[#1e1e1e]">
                        {orderNumber(order.id)}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${st.badge}`}
                      >
                        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {statusLabel(order.status)}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-light text-[#1e1e1e]">
                      {order.customer_name}
                    </h3>
                    <p className="mt-1 text-sm text-[#979797]">
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-2xl font-light tabular-nums text-[#1e1e1e]">
                      {formatPrice(order.total)}
                    </p>
                    <p className="mt-1 text-sm text-[#756a6a]">
                      {paymentLabel(order.payment_method)}
                    </p>
                  </div>
                </header>

                {/* Detalle */}
                <div className="grid grid-cols-1 gap-8 px-6 py-6 md:grid-cols-2">
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-sm font-medium text-[#1e1e1e]">Cliente</h4>
                      <div className="mt-2 space-y-1 text-sm text-[#5b5b5d]">
                        <p className="break-all">{order.customer_email}</p>
                        <p>{order.customer_phone || "Sin teléfono"}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-[#1e1e1e]">Entrega</h4>
                      <div className="mt-2 space-y-1 text-sm text-[#5b5b5d]">
                        {order.delivery_method === "shipping" ? (
                          <>
                            <p>Envío a domicilio</p>
                            <p>{order.shipping_street}</p>
                            <p>
                              {order.shipping_city}, {order.shipping_province}
                            </p>
                            <p>CP {order.shipping_postal_code}</p>
                          </>
                        ) : (
                          <>
                            <p>Retiro gratuito</p>
                            <p>Borges 1975, Palermo Soho</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-[#1e1e1e]">Artículos</h4>

                    <div className="mt-3 divide-y divide-[#f3efe6]">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between gap-4 py-2.5 text-sm first:pt-0"
                        >
                          <div className="text-[#3d3d3f]">
                            <p>{item.nombre}</p>
                            <p className="mt-0.5 text-[#979797]">
                              {item.color} · Cantidad: {item.cantidad}
                            </p>
                          </div>
                          <p className="shrink-0 tabular-nums text-[#3d3d3f]">
                            {formatPrice(
                              Number(item.precio_unitario) * item.cantidad
                            )}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-xl bg-[#faf7f0] p-4 text-sm tabular-nums text-[#756a6a]">
                      <div className="flex justify-between gap-3">
                        <span>Subtotal</span>
                        <span>{formatPrice(order.subtotal)}</span>
                      </div>

                      {Number(order.discount) > 0 && (
                        <div className="flex justify-between gap-3 text-emerald-800">
                          <span>Descuento</span>
                          <span>-{formatPrice(order.discount)}</span>
                        </div>
                      )}

                      <div className="flex justify-between gap-3">
                        <span>Envío</span>
                        <span>{formatPrice(order.shipping_cost)}</span>
                      </div>

                      <div className="flex justify-between gap-3 border-t border-[#e5dfd5] pt-2 font-medium text-[#1e1e1e]">
                        <span>Total</span>
                        <span>{formatPrice(order.total)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Notificaciones */}
                {order.notifications.length > 0 && (
                  <div className="border-t border-[#efeadf] px-6 py-4">
                    <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
                      <h4 className="text-sm font-medium text-[#1e1e1e]">Notificaciones</h4>

                      {order.notifications.map((notification) => (
                        <div key={notification.tipo} className="text-sm text-[#5b5b5d]">
                          <p className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full ${notificationDot(notification.status)}`}
                            />
                            {notification.tipo === "cliente"
                              ? "Correo al cliente"
                              : "Correo de administración"}
                            : {notificationLabel(notification.status)}
                          </p>
                          {notification.last_error && (
                            <p className="mt-1 max-w-md text-xs text-red-700">
                              {notification.last_error}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Acciones: transferencia */}
                {isActionableTransfer && (
                  <footer className="border-t border-[#efeadf] bg-[#faf7f0] px-6 py-5">
                    <p className="mb-4 max-w-2xl text-sm text-[#756a6a]">
                      Confirmá únicamente después de verificar que el dinero
                      ingresó en la cuenta bancaria. Poner en revisión o cancelar
                      no descuenta stock ni envía correos de confirmación.
                    </p>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => void confirmTransfer(order)}
                        disabled={busy}
                        className={btnPrimary}
                      >
                        {confirmingId === order.id && <Spinner />}
                        {confirmingId === order.id
                          ? "Confirmando..."
                          : "Confirmar transferencia"}
                      </button>

                      {order.status === "awaiting_transfer" && (
                        <button
                          type="button"
                          onClick={() => void updateTransferStatus(order, "under_review")}
                          disabled={busy}
                          className={btnSecondary}
                        >
                          {updatingId === order.id && <Spinner />}
                          {updatingId === order.id ? "Actualizando..." : "Marcar en revisión"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void updateTransferStatus(order, "cancelled")}
                        disabled={busy}
                        className={`${btnDanger} sm:ml-auto`}
                      >
                        {updatingId === order.id && <Spinner />}
                        {updatingId === order.id ? "Actualizando..." : "Cancelar pedido"}
                      </button>
                    </div>
                  </footer>
                )}

                {/* Acciones: efectivo */}
                {isActionableCash && (
                  <footer className="border-t border-[#efeadf] bg-[#faf7f0] px-6 py-5">
                    <p className="mb-4 max-w-2xl text-sm text-[#756a6a]">
                      Confirmá únicamente cuando recibas el efectivo en el punto de retiro. El stock se descuenta al confirmar el cobro, no al registrar el pedido.
                    </p>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => void confirmCashPayment(order)}
                        disabled={busy}
                        className={btnPrimary}
                      >
                        {confirmingId === order.id && <Spinner />}
                        {confirmingId === order.id
                          ? "Confirmando..."
                          : "Confirmar cobro"}
                      </button>

                      <button
                        type="button"
                        onClick={() => void cancelCashOrder(order)}
                        disabled={busy}
                        className={`${btnDanger} sm:ml-auto`}
                      >
                        {updatingId === order.id && <Spinner />}
                        {updatingId === order.id
                          ? "Cancelando..."
                          : "Cancelar pedido"}
                      </button>
                    </div>
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}