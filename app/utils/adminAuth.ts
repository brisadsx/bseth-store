
import { NextResponse } from "next/server";
import { createClient } from "@/app/utils/supabase/server";

export async function authorizeAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { error: "Configuración administrativa incompleta." },
        { status: 500 }
      ),
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (
    error ||
    !user ||
    user.email?.trim().toLowerCase() !== adminEmail
  ) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      ),
    };
  }

  return {
    authorized: true as const,
    user,
  };
}
