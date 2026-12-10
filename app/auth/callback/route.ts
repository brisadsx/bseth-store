import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/app/utils/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const requestedNext = request.nextUrl.searchParams.get("next");

  const next =
    requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/admin";

  if (!code) {
    return NextResponse.redirect(
      new URL("/admin/login?error=missing_code", request.url)
    );
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Error al verificar el enlace administrativo:", error.message);

    return NextResponse.redirect(
      new URL("/admin/login?error=invalid_link", request.url)
    );
  }

  return NextResponse.redirect(new URL(next, request.url));
}
