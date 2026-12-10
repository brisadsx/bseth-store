import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
const gmailUser = process.env.GMAIL_USER;
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

const shippingPrice = Number(
  process.env.BSETH_CABA_SHIPPING_PRICE
);

const mpClient = accessToken
  ? new MercadoPagoConfig({ accessToken })
  : null;

const paymentClient = mpClient
  ? new Payment(mpClient)
  : null;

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

function parseProducts(value: unknown): Array<{
  variantId: string;
  quantity: number;
}> {
  let parsed = value;

  if (typeof parsed === "string") {
    parsed = JSON.parse(parsed);
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Los productos del pago son inválidos");
  }

  return parsed.map((item) => {
    if (
      !item ||
      typeof item.variantId !== "string" ||
      !item.variantId.trim() ||
      !Number.isInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1 ||
      Number(item.quantity) > 10
    ) {
      throw new Error("Hay productos o cantidades inválidas");
    }

    return {
      variantId: item.variantId,
      quantity: Number(item.quantity),
    };
  });
}

async function sendTrackedEmail({
  pedidoId,
  tipo,
  to,
  subject,
  html,
}: {
  pedidoId: string;
  tipo: "cliente" | "admin";
  to: string;
  subject: string;
  html: string;
}) {
  if (!transporter || !gmailUser) {
    throw new Error("La configuración de Gmail está incompleta");
  }

  // Reclamar el envío en la base de datos.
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

  // Si ya se envió o existe otro proceso enviándolo,
  // no volver a iniciar el envío.
  if (claimed !== true) {
    console.log(
      `Correo ${tipo} omitido: ya enviado o en proceso. Pedido ${pedidoId}`
    );
    return;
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

export async function POST(request: NextRequest) {
  try {
    if (!paymentClient || !transporter || !gmailUser) {
      console.error("Faltan variables de entorno para el webhook");
      return NextResponse.json(
        { error: "Configuración del servidor incompleta" },
        { status: 500 }
      );
    }

    if (!Number.isFinite(shippingPrice) || shippingPrice !== 5500) {
      console.error("La tarifa de envío configurada no es válida");
      return NextResponse.json(
        { error: "Configuración de envío inválida" },
        { status: 500 }
      );
    }

    const url = new URL(request.url);

    const topic =
      url.searchParams.get("topic") ||
      url.searchParams.get("type");

    const paymentId =
      url.searchParams.get("data.id") ||
      url.searchParams.get("id");

    // Ignorar notificaciones que no correspondan a pagos.
    if (topic && topic !== "payment") {
      return NextResponse.json({ received: true });
    }

    if (!paymentId) {
      return NextResponse.json(
        { error: "Falta el identificador del pago" },
        { status: 400 }
      );
    }

    // Consultar el pago directamente a Mercado Pago.
    // No confiar en los datos enviados por la notificación.
    const payment = await paymentClient.get({
      id: paymentId,
    });

    if (payment.status !== "approved") {
      return NextResponse.json({
        received: true,
        status: payment.status,
      });
    }

    if (payment.currency_id !== "ARS") {
      throw new Error("La moneda del pago no es válida");
    }

    const metadata = payment.metadata as
      | Record<string, unknown>
      | undefined;

    if (!metadata) {
      throw new Error("El pago no contiene metadata");
    }

    const externalReference =
      payment.external_reference;

    const metadataReference =
      metadata.external_reference;

    if (
      !externalReference ||
      (metadataReference &&
        String(metadataReference) !== String(externalReference))
    ) {
      throw new Error("La referencia del pago no es válida");
    }

    const customerName = String(
      metadata.cliente_nombre ?? ""
    ).trim();

    const customerEmail = String(
      metadata.cliente_email ?? ""
    ).trim();

    const customerPhone = String(
      metadata.cliente_telefono ?? ""
    ).trim();

    const deliveryMethod = String(
      metadata.delivery_method ?? ""
    );

    const shippingZone = String(
      metadata.shipping_zone ?? ""
    );

    const shippingCost = Number(metadata.shipping_cost);

    const street = String(metadata.calle ?? "").trim();
    const city = String(metadata.ciudad ?? "").trim();
    const postalCode = String(
      metadata.codigo_postal ?? ""
    ).trim();
    const province = String(
      metadata.provincia ?? ""
    ).trim();

    if (
      !customerName ||
      !customerEmail ||
      !customerPhone ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
    ) {
      throw new Error("Los datos del cliente son inválidos");
    }

    // Validar entrega y envío.
    if (deliveryMethod === "shipping") {
      if (
        shippingZone !== "caba" ||
        shippingCost !== shippingPrice ||
        !street ||
        !city ||
        !province ||
        !/^(1[0-4][0-9]{2}|1000)$/.test(postalCode)
      ) {
        throw new Error("Los datos de envío de CABA son inválidos");
      }
    } else if (deliveryMethod === "pickup") {
      if (shippingCost !== 0 || shippingZone !== "") {
        throw new Error("Los datos de retiro son inválidos");
      }
    } else {
      throw new Error("El método de entrega es inválido");
    }

    const items = parseProducts(metadata.productos);

    // Procesar el pedido en Supabase.
    // La función SQL controla duplicados y descuenta el stock
    // solamente cuando registra el pago por primera vez.
    const { data, error } = await supabaseAdmin.rpc(
      "procesar_pago_bseth",
      {
        p_payment_id: String(payment.id),
        p_customer_name: customerName,
        p_customer_email: customerEmail,
        p_customer_phone: customerPhone,
        p_delivery_method: deliveryMethod,
        p_shipping_zone: shippingZone,
        p_shipping_cost: shippingCost,
        p_paid_amount: Number(payment.transaction_amount),
        p_items: items,
      }
    );

    if (error) {
      throw new Error(
        `Error al procesar el pedido: ${error.message}`
      );
    }

    if (!data?.success || !data?.pedido_id) {
      throw new Error(
        "Supabase no devolvió un identificador de pedido válido"
      );
    }

    // IMPORTANTE:
    // También recibimos pedido_id cuando el pago es duplicado.
    // Así podemos comprobar si quedó algún correo pendiente
    // sin volver a procesar el pedido ni descontar stock.
    const pedidoId = String(data.pedido_id);
    const isDuplicate = data.duplicate === true;

    console.log(
      `Pago ${payment.id}. Pedido ${pedidoId}. Duplicado: ${isDuplicate}`
    );

    // Recuperar los artículos registrados en el pedido.
    const { data: orderItems, error: itemsError } =
      await supabaseAdmin
        .from("pedido_items")
        .select("nombre, color, cantidad, precio_unitario")
        .eq("pedido_id", pedidoId);

    if (itemsError || !orderItems?.length) {
      throw new Error(
        `No se pudieron recuperar los artículos del pedido: ${
          itemsError?.message ?? "sin artículos"
        }`
      );
    }

    const subtotal = Number(data.subtotal);
    const total = Number(data.total);

    if (
      !Number.isFinite(subtotal) ||
      !Number.isFinite(total) ||
      !Number.isFinite(Number(payment.transaction_amount))
    ) {
      throw new Error("Los importes del pedido son inválidos");
    }

    const productsHtml = orderItems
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
      deliveryMethod === "shipping"
        ? `
          <p><strong>Entrega:</strong> Envío a domicilio</p>
          <p><strong>Dirección:</strong> ${escapeHtml(street)}</p>
          <p><strong>Ciudad:</strong> ${escapeHtml(city)}</p>
          <p><strong>Código postal:</strong> ${escapeHtml(postalCode)}</p>
          <p><strong>Provincia:</strong> ${escapeHtml(province)}</p>
        `
        : `
          <p><strong>Entrega:</strong> Retiro gratuito</p>
          <p><strong>Dirección de retiro:</strong> Borges 1975, Palermo Soho</p>
        `;

    const emailBase = `
      <div style="font-family:Arial,sans-serif;color:#5b5b5d;max-width:650px;margin:0 auto;">
        <h1 style="color:#5b5b5d;">Bseth</h1>
        <p>Pedido <strong>${escapeHtml(pedidoId)}</strong></p>

        <h2 style="font-size:18px;">Datos del cliente</h2>
        <p><strong>Nombre:</strong> ${escapeHtml(customerName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(customerEmail)}</p>
        <p><strong>Teléfono:</strong> ${escapeHtml(customerPhone)}</p>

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
        <p><strong>Envío:</strong> ${formatPrice(shippingCost)}</p>
        <p style="font-size:18px;">
          <strong>Total pagado:</strong> ${formatPrice(total)}
        </p>

        <p style="margin-top:30px;font-size:12px;color:#999;">
          Este correo confirma un pago aprobado mediante Mercado Pago.
        </p>
      </div>
    `;

    const customerHtml = `
      <div style="font-family:Arial,sans-serif;color:#5b5b5d;max-width:650px;margin:0 auto;">
        <h1 style="color:#5b5b5d;">¡Gracias por tu compra!</h1>
        <p>Hola ${escapeHtml(customerName)}, recibimos tu pago correctamente.</p>
        <p>Tu pedido quedó registrado y estamos preparando los próximos pasos.</p>
        ${emailBase}
      </div>
    `;

    // Los dos correos tienen registros independientes.
    // Si uno falla, el otro puede completarse igualmente.
    const emailResults = await Promise.allSettled([
      sendTrackedEmail({
        pedidoId,
        tipo: "cliente",
        to: customerEmail,
        subject: `Confirmación de tu compra - Bseth`,
        html: customerHtml,
      }),

      sendTrackedEmail({
        pedidoId,
        tipo: "admin",
        to: gmailUser,
        subject: `Nuevo pedido aprobado - ${pedidoId}`,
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

      // Mercado Pago puede reintentar la notificación.
      // Los correos ya registrados como enviados no se repiten.
      return NextResponse.json(
        {
          received: true,
          pedido_id: pedidoId,
          email_error: true,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      received: true,
      success: true,
      duplicate: isDuplicate,
      pedido_id: pedidoId,
    });
  } catch (error) {
    console.error("Error en webhook de Mercado Pago:", error);

    return NextResponse.json(
      {
        error: "No se pudo procesar la notificación",
      },
      { status: 500 }
    );
  }
}