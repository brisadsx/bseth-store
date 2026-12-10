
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
  calle?: string;
  ciudad?: string;
  codigoPostal?: string;
  provincia?: string;
}

interface CheckoutBody {
  items: CheckoutItem[];
  deliveryMethod: "shipping" | "pickup";
  shippingZone?: string;
  customerData: CustomerData;
}

interface TransferOrderResult {
  pedido_id: string;
  status: string;
  subtotal: number;
  discount: number;
  shipping_cost: number;
  total: number;
}

const WHATSAPP_NUMBER = process.env.BSETH_WHATSAPP_NUMBER;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CheckoutBody;

    const {
      items,
      deliveryMethod,
      shippingZone,
      customerData,
    } = body;

    // 1. Validar configuración del servidor.

    if (!WHATSAPP_NUMBER) {
      throw new Error("Falta configurar BSETH_WHATSAPP_NUMBER.");
    }

    const whatsappNumber = WHATSAPP_NUMBER.replace(/\D/g, "");

    if (whatsappNumber.length < 10 || whatsappNumber.length > 15) {
      throw new Error("El número de WhatsApp configurado es inválido.");
    }

    // 2. Validar los datos básicos.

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

    if (!["shipping", "pickup"].includes(deliveryMethod)) {
      return NextResponse.json(
        { error: "Método de entrega inválido." },
        { status: 400 }
      );
    }

    // 3. Validar y agrupar variantes.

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

    // 4. Validar entrega y calcular el envío en el servidor.

    let shippingCost = 0;

    if (deliveryMethod === "shipping") {
      if (
        shippingZone !== "caba" ||
        !customerData.calle?.trim() ||
        !customerData.ciudad?.trim() ||
        !customerData.codigoPostal?.trim()
      ) {
        return NextResponse.json(
          { error: "Completá correctamente los datos de envío." },
          { status: 400 }
        );
      }

      const postalCode = Number(customerData.codigoPostal);

      if (
        !/^\d{4}$/.test(customerData.codigoPostal) ||
        !Number.isInteger(postalCode) ||
        postalCode < 1000 ||
        postalCode > 1499
      ) {
        return NextResponse.json(
          { error: "Por el momento, solo realizamos envíos dentro de CABA." },
          { status: 400 }
        );
      }

      const configuredRate = Number(
        process.env.BSETH_CABA_SHIPPING_PRICE
      );

      if (!Number.isFinite(configuredRate) || configuredRate <= 0) {
        throw new Error("La tarifa de envío de CABA no está configurada.");
      }

      shippingCost = configuredRate;
    }

    // 5. Crear el pedido mediante la función SQL transaccional.

    const rpcItems = [...quantities.entries()].map(
      ([variantId, quantity]) => ({
        variantId,
        quantity,
      })
    );

    const { data, error } = await supabaseAdmin.rpc(
      "crear_pedido_transferencia",
      {
        p_items: rpcItems,
        p_customer_name: customerData.nombre.trim(),
        p_customer_email: customerData.email.trim().toLowerCase(),
        p_customer_phone: customerData.telefono.trim(),
        p_delivery_method: deliveryMethod,
        p_shipping_street:
          deliveryMethod === "shipping"
            ? customerData.calle!.trim()
            : null,
        p_shipping_city:
          deliveryMethod === "shipping"
            ? customerData.ciudad!.trim()
            : null,
        p_shipping_postal_code:
          deliveryMethod === "shipping"
            ? customerData.codigoPostal!.trim()
            : null,
        p_shipping_province:
          deliveryMethod === "shipping"
            ? customerData.provincia?.trim() || "C"
            : null,
        p_shipping_cost: shippingCost,
      }
    );

    if (error) {
      console.error("Error creando pedido por transferencia:", error);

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
        message.includes("Faltan") ||
        message.includes("CABA") ||
        message.includes("vacío") ||
        message.includes("máxima") ||
        message.includes("cantidad") ||
        message.includes("Método") ||
        message.includes("retiro")
      ) {
        return NextResponse.json(
          { error: message },
          { status: 400 }
        );
      }

      throw new Error("No se pudo registrar el pedido.");
    }

    const order = data as TransferOrderResult;

    if (!order?.pedido_id || !Number.isFinite(Number(order.total))) {
      throw new Error("La base de datos devolvió un pedido inválido.");
    }

    // 6. Preparar el número de pedido y el mensaje de WhatsApp.

    const orderNumber = `BSETH-${order.pedido_id
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase()}`;

    const deliveryText =
      deliveryMethod === "shipping"
        ? "Envío a domicilio en CABA"
        : "Retiro en Borges 1975, Palermo Soho";

    const message = [
      "¡Hola, Bseth! Acabo de realizar un pedido mediante transferencia.",
      "",
      `Pedido: ${orderNumber}`,
      `Importe a transferir: $${Number(order.total).toLocaleString("es-AR")}`,
      `Entrega: ${deliveryText}`,
      "",
      "Te envío el comprobante para que puedan verificar el pago y confirmar mi pedido.",
    ].join("\n");

    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      message
    )}`;

    // 7. Devolver el resultado al checkout.

    return NextResponse.json({
      success: true,
      orderId: order.pedido_id,
      orderNumber,
      status: order.status,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      shippingCost: Number(order.shipping_cost),
      total: Number(order.total),
      whatsappUrl,
    });
  } catch (error) {
    console.error("Error en checkout de transferencia:", error);

    return NextResponse.json(
      {
        error:
          "No se pudo registrar el pedido. Revisá los datos e intentá nuevamente.",
      },
      { status: 500 }
    );
  }
}
