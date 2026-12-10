"use client";

import { useState } from "react";

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleLogin() {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo solicitar el acceso.");
      }

      setMessage(data.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error inesperado."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fffbf0] flex items-center justify-center px-6">
      <section className="w-full max-w-md">

        <h1 className="text-4xl font-light tracking-tight text-[#1e1e1e] mb-4">
          Nuestra sección de administración :)
        </h1>

        <p className="text-[15px] leading-5 text-[#756a6a] mb-9">
          Solicitá un enlace de acceso a tu correo electrónico para ingresar al panel de administración.
        </p>

        <button
          type="button"
          onClick={handleLogin}
          disabled={loading}
          className="w-full bg-[#FFEE8C] text-[#1e1e1e] py-4 text-[17px] tracking-tight transition-opacity hover:opacity-80 disabled:opacity-50 rounded-[12px] "
        >
          {loading ? "Enviando enlace..." : "Enviar enlace de acceso"}
        </button>

        {message && (
          <p
            role="status"
            className="mt-6 text-[15px] leading-4 text-[#5b5b5d]"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 text-sm leading-6 text-red-700"
          >
            {error}
          </p>
        )}

        <p className="mt-10 text-[15px] leading-4 text-[#979797]">
          Acceso privado. Si no sos la administradora, no intentes ingresar.
        </p>
      </section>
    </main>
  );
}
