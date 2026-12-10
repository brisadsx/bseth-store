
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { authorizeAdmin } from "@/app/utils/adminAuth";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

type OrderItem = {
  nombre: string;
  color: string | null;
  cantidad: number;
  precio_unitario: number;
};

type NotificationType = "cliente" | "admin";

const gmailUser = process.env.GMAIL_USER;
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

const transporter =
  gmailUser && gmailAppPassword
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailAppPassword,
        },
      })
    : null;

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

async function sendTrackedEmail({
  pedidoId,
  tipo,
  to,
  subject,
  html,
}: {
  pedidoId: string;
  tipo: NotificationType;
  to: string;
  subject: string;
  html: string;
}): Promise<{ tipo: NotificationType; status: string; error?: string }> {
  if (!transporter || !gmailUser) {
    throw new Error("La configuración de Gmail está incompleta.");
  }

  const { data: claimed, error: claimError } =
    await supabaseAdmin.rpc("tomar_notificacion_pedido", {
      p_pedido_id: pedidoId,
      p_tipo: tipo,
    });

  if (claimError) {
    throw new Error(
      `No se pudo reclamar el correo ${tipo}: ${claimError.message}`
    );
  }

  if (claimed !== true) {
    return {
      tipo,
      status: "skipped",
    };
  }

  try {
    await transporter.sendMail({
      from: `"Bseth" <${gmailUser}>`,
      to,
      subject,
      html,
    });

    const { error: finishError } = await supabaseAdmin.rpc(
      "finalizar_notificacion_pedido",
      {
        p_pedido_id: pedidoId,
        p_tipo: tipo,
        p_exito: true,
        p_error: null,
      }
    );

    if (finishError) {
      throw new Error(
        `El correo se envió, pero no se pudo registrar como enviado: ${finishError.message}`
      );
    }

    console.log(`Correo ${tipo} enviado. Pedido ${pedidoId}`);

    return {
      tipo,
      status: "sent",
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error desconocido";

    const { error: finishError } = await supabaseAdmin.rpc(
      "finalizar_notificacion_pedido",
      {
        p_pedido_id: pedidoId,
        p_tipo: tipo,
        p_exito: false,
        p_error: message.slice(0, 1000),
      }
    );

    if (finishError) {
      console.error(
        `No se pudo registrar el fallo del correo ${tipo}:`,
        finishError
      );
    }

    throw error;
  }
}

export async function POST(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await authorizeAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    const { id } = await context.params;

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { error: "Identificador de pedido inválido." },
        { status: 400 }
      );
    }

    // Confirmar el pago y descontar stock de forma atómica.
    // La función SQL evita repetir el descuento si el pedido ya fue aprobado.
    const { data, error } = await supabaseAdmin.rpc(
      "confirmar_pago_efectivo_bseth",
      {
        p_pedido_id: id,
      }
    );

    if (error) {
      console.error("Error confirmando pago en efectivo:", error);

      const message = error.message || "";

      if (
        message.includes("Stock insuficiente") ||
        message.includes("no existe") ||
        message.includes("no corresponde") ||
        message.includes("no está pendiente") ||
        message.includes("no tiene artículos")
      ) {
        return NextResponse.json(
          { error: message },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "No se pudo confirmar el pago en efectivo." },
        { status: 500 }
      );
    }

    if (!data?.success || !data?.pedido_id) {
      return NextResponse.json(
        { error: "La base de datos no confirmó el pedido." },
        { status: 500 }
      );
    }

    const pedidoId = String(data.pedido_id);

    // Recuperar los datos definitivos guardados en la base de datos.
    const [
      { data: order, error: orderError },
      { data: items, error: itemsError },
    ] = await Promise.all([
      supabaseAdmin
        .from("pedidos")
        .select(`
          id,
          customer_name,
          customer_email,
          customer_phone,
          delivery_method,
          shipping_street,
          shipping_city,
          shipping_postal_code,
          shipping_province,
          subtotal,
          discount,
          shipping_cost,
          total,
          payment_method,
          status
        `)
        .eq("id", pedidoId)
        .single(),

      supabaseAdmin
        .from("pedido_items")
        .select("nombre, color, cantidad, precio_unitario")
        .eq("pedido_id", pedidoId),
    ]);

    if (orderError || !order) {
      console.error("No se pudieron recuperar los datos del pedido:", orderError);

      return NextResponse.json({
        success: true,
        duplicate: data.duplicate === true,
        order: data,
        email_error: true,
        message:
          "El pago quedó confirmado, pero no se pudieron recuperar los datos para enviar los correos.",
      });
    }

    if (
      order.payment_method !== "cash" ||
      order.delivery_method !== "pickup" ||
      order.status !== "approved"
    ) {
      console.error("El pedido confirmado no corresponde a un pago en efectivo válido.");

      return NextResponse.json({
        success: true,
        duplicate: data.duplicate === true,
        order: data,
        email_error: true,
        message:
          "El pedido quedó confirmado, pero sus datos no corresponden al flujo de pago en efectivo.",
      });
    }

    if (itemsError || !items?.length) {
      console.error("No se pudieron recuperar los artículos:", itemsError);

      return NextResponse.json({
        success: true,
        duplicate: data.duplicate === true,
        order: data,
        email_error: true,
        message:
          "El pago quedó confirmado, pero no se pudieron recuperar los artículos para los correos.",
      });
    }

    if (!transporter || !gmailUser) {
      console.error("La configuración de Gmail está incompleta.");

      return NextResponse.json({
        success: true,
        duplicate: data.duplicate === true,
        order: data,
        email_error: true,
        message:
          "El pago quedó confirmado, pero la configuración de Gmail está incompleta.",
      });
    }

    const customerEmail = String(order.customer_email ?? "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      console.error("El email del cliente no es válido.");

      return NextResponse.json({
        success: true,
        duplicate: data.duplicate === true,
        order: data,
        email_error: true,
        message:
          "El pago quedó confirmado, pero el email del cliente no es válido.",
      });
    }

    const productsHtml = (items as OrderItem[])
      .map((item) => {
        const name = escapeHtml(item.nombre);
        const color = escapeHtml(item.color || "Sin especificar");
        const quantity = Number(item.cantidad);
        const price = Number(item.precio_unitario);

        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #eee;">
              ${name}<br>
              <span style="color:#777;font-size:13px;">
                Color: ${color}
              </span>
            </td>
            <td style="padding:10px;text-align:center;border-bottom:1px solid #eee;">
              ${quantity}
            </td>
            <td style="padding:10px;text-align:right;border-bottom:1px solid #eee;">
              ${formatPrice(price * quantity)}
            </td>
          </tr>
        `;
      })
      .join("");

    const deliveryHtml =
      order.delivery_method === "shipping"
        ? `
          <p><strong>Entrega:</strong> Envío a domicilio</p>
          <p><strong>Dirección:</strong> ${escapeHtml(order.shipping_street)}</p>
          <p><strong>Ciudad:</strong> ${escapeHtml(order.shipping_city)}</p>
          <p><strong>Código postal:</strong> ${escapeHtml(order.shipping_postal_code)}</p>
          <p><strong>Provincia:</strong> ${escapeHtml(order.shipping_province)}</p>
        `
        : `
          <p><strong>Entrega:</strong> Retiro gratuito</p>
          <p><strong>Dirección de retiro:</strong> Borges 1975, Palermo Soho</p>
        `;

    const subtotal = Number(order.subtotal);
    const discount = Number(order.discount);
    const shippingCost = Number(order.shipping_cost);
    const total = Number(order.total);

    if (
      ![subtotal, discount, shippingCost, total].every(Number.isFinite)
    ) {
      console.error("Los importes del pedido no son válidos.");

      return NextResponse.json({
        success: true,
        duplicate: data.duplicate === true,
        order: data,
        email_error: true,
        message:
          "El pago quedó confirmado, pero los importes guardados no son válidos para generar los correos.",
      });
    }

    const emailBase = `
      <div style="font-family:Arial,sans-serif;color:#5b5b5d;max-width:650px;margin:0 auto;">
        <h1 style="color:#5b5b5d;">Bseth</h1>
        <p>Pedido <strong>${escapeHtml(pedidoId)}</strong></p>

        <h2 style="font-size:18px;">Datos del cliente</h2>
        <p><strong>Nombre:</strong> ${escapeHtml(order.customer_name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(customerEmail)}</p>
        <p><strong>Teléfono:</strong> ${escapeHtml(order.customer_phone)}</p>

        <h2 style="font-size:18px;">Productos</h2>
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>
              <th style="padding:10px;text-align:left;">Producto</th>
              <th style="padding:10px;text-align:center;">Cantidad</th>
              <th style="padding:10px;text-align:right;">Importe</th>
            </tr>
          </thead>
          <tbody>${productsHtml}</tbody>
        </table>

        <h2 style="font-size:18px;">Entrega</h2>
        ${deliveryHtml}

        <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">

        <p><strong>Subtotal:</strong> ${formatPrice(subtotal)}</p>
        ${discount > 0 ? `<p><strong>Descuento por pago en efectivo:</strong> -${formatPrice(discount)}</p>` : ""}
        <p><strong>Envío:</strong> ${formatPrice(shippingCost)}</p>
        <p style="font-size:18px;">
          <strong>Total pagado:</strong> ${formatPrice(total)}
        </p>

        <p><strong>Medio de pago:</strong> Efectivo al retirar</p>
        <p style="margin-top:30px;font-size:12px;color:#999;">
          Este correo confirma que registramos y confirmamos el pago en efectivo de tu pedido.
        </p>
      </div>
    `;

    const customerHtml = `
      <div style="font-family:Arial,sans-serif;color:#5b5b5d;max-width:650px;margin:0 auto;">
        <h1 style="color:#5b5b5d;">¡Gracias por tu compra!</h1>
        <p>Hola ${escapeHtml(order.customer_name)}, confirmamos que recibimos el pago en efectivo de tu pedido.</p>
        <p>Tu pedido quedó aprobado y estamos preparando los próximos pasos.</p>
        ${emailBase}
      </div>
    `;

    // Cada correo tiene su propio registro.
    // El fallo de uno no impide intentar enviar el otro.
    const emailResults = await Promise.allSettled([
      sendTrackedEmail({
        pedidoId,
        tipo: "cliente",
        to: customerEmail,
        subject: "Confirmación de tu compra - Bseth",
        html: customerHtml,
      }),

      sendTrackedEmail({
        pedidoId,
        tipo: "admin",
        to: gmailUser,
        subject: `Nuevo pedido pagado en efectivo - ${pedidoId}`,
        html: emailBase,
      }),
    ]);

    const emailErrors = emailResults
      .filter(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected"
      )
      .map((result) =>
        result.reason instanceof Error
          ? result.reason.message
          : String(result.reason)
      );

    if (emailErrors.length > 0) {
      console.error(
        `Error en los correos del pedido ${pedidoId}:`,
        emailErrors
      );
    }

    return NextResponse.json({
      success: true,
      duplicate: data.duplicate === true,
      order: data,
      emails: emailResults.map((result, index) => {
        const tipo: NotificationType = index === 0 ? "cliente" : "admin";

        if (result.status === "fulfilled") {
          return result.value;
        }

        return {
          tipo,
          status: "failed",
          error:
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason),
        };
      }),
      email_error: emailErrors.length > 0,
    });
  } catch (error) {
    console.error("Error en confirmación administrativa:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al confirmar el pago en efectivo." },
      { status: 500 }
    );
  }
}
