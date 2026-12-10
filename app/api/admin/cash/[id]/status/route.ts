import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/app/utils/adminAuth";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authorizeAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    const { id } = await context.params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "El identificador del pedido no es válido." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);

    if (body?.status !== "cancelled") {
      return NextResponse.json(
        { error: "El único estado permitido para esta operación es cancelled." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin.rpc(
      "actualizar_estado_efectivo_bseth",
      {
        p_pedido_id: id,
        p_nuevo_estado: "cancelled",
      }
    );

    if (error) {
      console.error("Error al cancelar pedido en efectivo:", error);

      const message = error.message.toLowerCase();

      if (message.includes("no existe")) {
        return NextResponse.json(
          { error: "El pedido no existe." },
          { status: 404 }
        );
      }

      if (
        message.includes("no corresponde") ||
        message.includes("solo se puede") ||
        message.includes("solo se pueden") ||
        message.includes("no permitido")
      ) {
        return NextResponse.json(
          { error: error.message },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "No se pudo cancelar el pedido." },
        { status: 500 }
      );
    }

    if (!data || data.success !== true) {
      return NextResponse.json(
        { error: "La base de datos no confirmó la cancelación." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      duplicate: data.duplicate === true,
      order: data,
    });
  } catch (error) {
    console.error("Error inesperado al cancelar pedido en efectivo:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al cancelar el pedido." },
      { status: 500 }
    );
  }
}
