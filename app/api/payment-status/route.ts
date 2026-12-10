import { NextRequest, NextResponse } from "next/server";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

const mpClient = accessToken
  ? new MercadoPagoConfig({ accessToken })
  : null;

const paymentClient = mpClient
  ? new Payment(mpClient)
  : null;

export async function GET(request: NextRequest) {
  try {
    if (!paymentClient) {
      return NextResponse.json(
        { error: "La verificación de pagos no está configurada." },
        { status: 500 }
      );
    }

    const paymentId =
      request.nextUrl.searchParams.get("payment_id") ||
      request.nextUrl.searchParams.get("collection_id");

    if (!paymentId || !/^\d+$/.test(paymentId)) {
      return NextResponse.json(
        { error: "Identificador de pago inválido." },
        { status: 400 }
      );
    }

    // Consultar el estado real directamente a Mercado Pago.
    const payment = await paymentClient.get({
      id: paymentId,
    });

    if (payment.currency_id !== "ARS") {
      return NextResponse.json(
        { error: "La moneda del pago no es válida." },
        { status: 400 }
      );
    }

    // Un pago no aprobado nunca confirma un pedido.
    if (payment.status !== "approved") {
      return NextResponse.json({
        status: payment.status || "unknown",
        registered: false,
      });
    }

    // Comprobar que el webhook haya registrado el pedido.
    const { data: order, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, status")
      .eq("payment_id", String(payment.id))
      .maybeSingle();

    if (error) {
      console.error(
        "Error verificando el pedido en Supabase:",
        error
      );

      return NextResponse.json(
        { error: "No se pudo verificar el registro del pedido." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "approved",
      registered: Boolean(order && order.status === "approved"),
    });
  } catch (error) {
    console.error("Error verificando pago:", error);

    return NextResponse.json(
      { error: "No se pudo consultar el estado del pago." },
      { status: 500 }
    );
  }
}