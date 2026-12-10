
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/app/utils/adminAuth";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await authorizeAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    const { data: orders, error: ordersError } =
      await supabaseAdmin
        .from("pedidos")
        .select(`
          id,
          payment_id,
          status,
          customer_name,
          customer_email,
          customer_phone,
          delivery_method,
          shipping_zone,
          shipping_cost,
          subtotal,
          discount,
          total,
          created_at,
          payment_method,
          shipping_street,
          shipping_city,
          shipping_postal_code,
          shipping_province
        `)
        .order("created_at", { ascending: false })
        .limit(100);

    if (ordersError) {
      throw ordersError;
    }

    const orderIds = (orders ?? []).map((order) => order.id);

    if (orderIds.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const [
      { data: items, error: itemsError },
      { data: notifications, error: notificationsError },
    ] = await Promise.all([
      supabaseAdmin
        .from("pedido_items")
        .select(`
          id,
          pedido_id,
          producto_id,
          nombre,
          color,
          cantidad,
          precio_unitario
        `)
        .in("pedido_id", orderIds),

      supabaseAdmin
        .from("notificaciones_pedido")
        .select(`
          pedido_id,
          tipo,
          status,
          attempts,
          last_error,
          sent_at,
          updated_at
        `)
        .in("pedido_id", orderIds),
    ]);

    if (itemsError) {
      throw itemsError;
    }

    if (notificationsError) {
      throw notificationsError;
    }

    const result = (orders ?? []).map((order) => ({
      ...order,
      items: (items ?? []).filter(
        (item) => item.pedido_id === order.id
      ),
      notifications: (notifications ?? []).filter(
        (notification) => notification.pedido_id === order.id
      ),
    }));

    return NextResponse.json({ orders: result });
  } catch (error) {
    console.error("Error recuperando pedidos administrativos:", error);

    return NextResponse.json(
      { error: "No se pudieron recuperar los pedidos." },
      { status: 500 }
    );
  }
}
