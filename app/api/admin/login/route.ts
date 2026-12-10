import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/app/utils/supabase/server";

export async function POST(request: NextRequest) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail) {
    return NextResponse.json(
      { error: "La configuración del administrador está incompleta." },
      { status: 500 }
    );
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithOtp({
    email: adminEmail,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${request.nextUrl.origin}/auth/callback?next=/admin`,
    },
  });

  if (error) {
    console.error("Error al solicitar acceso administrativo:", error.message);

    return NextResponse.json(
      { error: "No se pudo enviar el enlace de acceso. Revisá la configuración de Supabase Auth." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Si la cuenta está habilitada, recibirás un enlace de acceso en el correo administrador.",
  });
}
