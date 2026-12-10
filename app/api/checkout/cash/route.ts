import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

interface CheckoutItem {
  variantId: string;
  quantity: number;
}

interface CustomerData {
  nombre: string;
  email: string;
  telefono: string;
}

interface CheckoutBody {
  items: CheckoutItem[];
  deliveryMethod: "pickup" | "shipping";
  customerData: CustomerData;
}

interface CashOrderResult {
  pedido_id: string;
  status: string;
  payment_method: string;
  subtotal: number;
  discount: number;
  shipping_cost: number;
  total: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CheckoutBody;

    const { items, deliveryMethod, customerData } = body;

    // El efectivo solo está disponible para retiro.

    if (deliveryMethod !== "pickup") {
      return NextResponse.json(
        { error: "El pago en efectivo solo está disponible con retiro." },
        { status: 400 }
      );
    }

    // Validar los datos básicos.

    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      return NextResponse.json(
        { error: "El carrito está vacío o contiene demasiados artículos." },
        { status: 400 }
      );
    }

    if (
      !customerData?.nombre?.trim() ||
      customerData.nombre.trim().length < 2 ||
      !customerData.email?.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerData.email.trim()) ||
      !customerData.telefono?.trim()
    ) {
      return NextResponse.json(
        { error: "Completá correctamente tus datos de contacto." },
        { status: 400 }
      );
    }

    // Validar y agrupar variantes.

    const quantities = new Map<string, number>();

    for (const item of items) {
      if (
        typeof item.variantId !== "string" ||
        !item.variantId.trim() ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      ) {
        return NextResponse.json(
          { error: "Hay productos o cantidades inválidas." },
          { status: 400 }
        );
      }

      const variantId = item.variantId.trim();
      const current = quantities.get(variantId) ?? 0;
      const next = current + item.quantity;

      if (next > 10) {
        return NextResponse.json(
          { error: "La cantidad máxima por variante es 10." },
          { status: 400 }
        );
      }

      quantities.set(variantId, next);
    }

    const totalQuantity = [...quantities.values()].reduce(
      (sum, quantity) => sum + quantity,
      0
    );

    if (totalQuantity > 10) {
      return NextResponse.json(
        { error: "La cantidad máxima por pedido es 10 unidades." },
        { status: 400 }
      );
    }

    // Crear el pedido mediante la función SQL transaccional.

    const rpcItems = [...quantities.entries()].map(
      ([variantId, quantity]) => ({
        variantId,
        quantity,
      })
    );

    const { data, error } = await supabaseAdmin.rpc(
      "crear_pedido_efectivo",
      {
        p_items: rpcItems,
        p_customer_name: customerData.nombre.trim(),
        p_customer_email: customerData.email.trim().toLowerCase(),
        p_customer_phone: customerData.telefono.trim(),
      }
    );

    if (error) {
      console.error("Error creando pedido en efectivo:", error);

      const message = error.message || "";

      if (
        message.includes("Stock insuficiente") ||
        message.includes("Producto no disponible")
      ) {
        return NextResponse.json(
          { error: message },
          { status: 409 }
        );
      }

      if (
        message.includes("inválido") ||
        message.includes("inválida") ||
        message.includes("vacío") ||
        message.includes("máxima") ||
        message.includes("cantidad")
      ) {
        return NextResponse.json(
          { error: message },
          { status: 400 }
        );
      }

      throw new Error("No se pudo registrar el pedido en efectivo.");
    }

    const order = data as CashOrderResult;

    if (
      !order?.pedido_id ||
      order.status !== "awaiting_cash_payment" ||
      order.payment_method !== "cash" ||
      !Number.isFinite(Number(order.total))
    ) {
      throw new Error("La base de datos devolvió un pedido inválido.");
    }

    const orderNumber = `BSETH-${order.pedido_id
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase()}`;

    return NextResponse.json({
      success: true,
      orderId: order.pedido_id,
      orderNumber,
      status: order.status,
      paymentMethod: order.payment_method,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      shippingCost: Number(order.shipping_cost),
      total: Number(order.total),
      pickupAddress: "Borges 1975, Palermo Soho",
    });
  } catch (error) {
    console.error("Error en checkout de efectivo:", error);

    return NextResponse.json(
      {
        error:
          "No se pudo registrar el pedido. Revisá los datos e intentá nuevamente.",
      },
      { status: 500 }
    );
  }
}
