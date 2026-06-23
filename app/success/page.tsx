
"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useCart } from "@/store/useCart";

export default function SuccessPage() {
  const { clearCart } = useCart();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return (
    <main
      className="min-h-screen bg-[#F6EEE9] flex flex-col items-center justify-center px-6 text-center"
      style={{ fontFamily: "var(--font-helvetica), sans-serif" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center gap-7 max-w-sm"
      >

        {/* Ícono check */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.2 }}
          className="w-20 h-20 rounded-full bg-[#FDE977] flex items-center justify-center shadow-sm"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#421A1E"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </motion.div>

        {/* Título */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="flex flex-col gap-3"
        >
          <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-[#421A1E]">
            ¡Pedido confirmado!
          </h1>
          <p className="text-base md:text-lg text-[#7B6B64] leading-relaxed">
            Tu pago fue procesado correctamente. Te contactamos pronto para coordinar la entrega.
          </p>
        </motion.div>

        {/* Divider decorativo */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          className="w-16 h-[2px] bg-[#E6D8CF] rounded-full"
        />

        {/* Info adicional */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col gap-3 bg-[#FFFDFB] border border-[#E6D8CF] rounded-sm p-5 w-full text-left shadow-sm"
        >
          <p className="text-sm font-semibold text-[#421A1E] uppercase tracking-wider">¿Qué pasa ahora?</p>
          <ul className="flex flex-col gap-2 text-sm text-[#7B6B64]">
            <li className="flex items-start gap-2">
              <span className="text-[#BD7A50] font-bold mt-0.5">01.</span>
              Revisamos tu pedido y te confirmamos por WhatsApp.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#BD7A50] font-bold mt-0.5">02.</span>
              Coordinamos la entrega o el punto de retiro.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#BD7A50] font-bold mt-0.5">03.</span>
              Tu bolso llega a tu puerta o te esperamos en Borges 1975.
            </li>
          </ul>
        </motion.div>

        {/* CTA volver */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75 }}
        >
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#BD7A50] hover:text-[#8C5A39] underline underline-offset-4 transition-colors"
          >
            ← Seguir comprando
          </Link>
        </motion.div>

      </motion.div>
    </main>
  );
}