
import { redirect } from "next/navigation";
import { createClient } from "@/app/utils/supabase/server";
import AdminOrders from "./AdminOrders";

async function logoutAction() {
  "use server";

  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/admin/login");
}

export default async function AdminPage() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail) {
    throw new Error("Falta configurar ADMIN_EMAIL en el servidor.");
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
    redirect("/admin/login");
  }

  return (
    <main className="min-h-screen bg-[#fffbf0] px-6 py-10 md:px-12">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between border-b border-[#d5d5d5] pb-7">
          <div>
        
            <h1 className="mt-2 text-3xl font-light text-[#1e1e1e]">
              Administración
            </h1>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="text-[17px] tracking-tight text-[#756a6a] transition-colors hover:text-[#1e1e1e]"
            >
              Cerrar sesión
            </button>
          </form>
        </header>

        <section className="pt-10">

          <h2 className="mt-3 text-2xl font-light text-[#1e1e1e]">
            Acá gestionamos todo lo comercial de Bseth.
          </h2>

          <p className="mt-2 text-[15px] text-[#756a6a]">
            Sesión iniciada como {user.email}
          </p>
        </section>

        <AdminOrders />
      </div>
    </main>
  );
}
