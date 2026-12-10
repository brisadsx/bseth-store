"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useCart } from "@/store/useCart";

type PaymentState =
  | "checking"
  | "approved"
  | "pending"
  | "rejected"
  | "waiting"
  | "error";

export default function SuccessPage() {
  const clearCart = useCart((state) => state.clearCart);
  const [paymentState, setPaymentState] =
    useState<PaymentState>("checking");

  useEffect(() => {
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const params = new URLSearchParams(window.location.search);

    const paymentId =
      params.get("payment_id") ||
      params.get("collection_id");

    const result = params.get("result");

    if (!paymentId) {
      const nextState: PaymentState =
        result === "failure"
          ? "rejected"
          : result === "pending"
            ? "pending"
            : "error";

      timeout = setTimeout(() => {
        if (!cancelled) {
          setPaymentState(nextState);
        }
      }, 0);

      return () => {
        cancelled = true;

        if (timeout) {
          clearTimeout(timeout);
        }
      };
    }

    let attempts = 0;
    const maxAttempts = 20;

    const verifyPayment = async () => {
      try {
        const response = await fetch(
          `/api/payment-status?payment_id=${encodeURIComponent(paymentId)}`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("No se pudo verificar el pago.");
        }

        const data = await response.json();

        if (cancelled) return;

        if (data.status === "approved" && data.registered) {
          setPaymentState("approved");
          clearCart();
          return;
        }

        if (
          data.status === "rejected" ||
          data.status === "cancelled"
        ) {
          setPaymentState("rejected");
          return;
        }

        if (data.status === "approved" && !data.registered) {
          setPaymentState("waiting");
        } else {
          setPaymentState("pending");
        }
      } catch (error) {
        console.error("Error verificando el pago:", error);

        if (cancelled) return;

        setPaymentState("waiting");
      }

      attempts += 1;

      if (attempts < maxAttempts && !cancelled) {
        timeout = setTimeout(verifyPayment, 3000);
      } else if (!cancelled) {
        setPaymentState((current) =>
          current === "pending" ? "pending" : "waiting"
        );
      }
    };

    verifyPayment();

    return () => {
      cancelled = true;

      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [clearCart]);

  const isApproved = paymentState === "approved";
  const isRejected = paymentState === "rejected";
  const isPending = paymentState === "pending";
  const isChecking =
    paymentState === "checking" || paymentState === "waiting";

  const title = isApproved
    ? "¡Pedido confirmado!"
    : isRejected
      ? "El pago no se completó"
      : isPending
        ? "Tu pago está pendiente"
        : isChecking
          ? "Estamos verificando tu pago"
          : "No pudimos verificar el pago";

  const description = isApproved
    ? "Tu pago fue aprobado y tu pedido quedó registrado. En breve recibirás un mensaje con los detalles."
    : isRejected
      ? "Mercado Pago no pudo completar el pago. Podés volver al checkout e intentar nuevamente."
      : isPending
        ? "Mercado Pago todavía está procesando tu pago. Te avisaremos cuando tengamos una confirmación."
        : isChecking
          ? "Estamos comprobando el estado de tu pago y el registro de tu pedido. No necesitás realizar otra compra."
          : "No recibimos los datos necesarios para comprobar el pago. Si ya pagaste, no vuelvas a comprar: contactanos para revisar tu operación.";

  return (
    <main
      className="min-h-screen bg-[#F6EEE9] flex flex-col items-center justify-center px-6 py-16 text-center"
      style={{ fontFamily: "var(--font-helvetica), sans-serif" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.6,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="flex flex-col items-center gap-7 max-w-sm"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 180,
            damping: 14,
            delay: 0.2,
          }}
          className="w-20 h-20 rounded-full bg-[#FDE977] flex items-center justify-center shadow-sm"
        >
          {isApproved ? (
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
          ) : isRejected ? (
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "linear",
              }}
              className="w-8 h-8 rounded-full border-[3px] border-[#421A1E]/20 border-t-[#421A1E]"
            />
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="flex flex-col gap-3"
        >
          <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-[#421A1E]">
            {title}
          </h1>

          <p className="text-base md:text-lg text-[#7B6B64] leading-tight">
            {description}
          </p>
        </motion.div>

        {isApproved && (
          <>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.5, duration: 0.4 }}
              className="w-16 h-[2px] bg-[#E6D8CF] rounded-full"
            />

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col gap-3"
            >
              <p className="text-[18px] font-semibold text-[#421A1E] tracking-tight">
                ¿Qué pasa ahora?
              </p>

              <ul className="flex flex-col gap-2 leading-tight text-[15px] text-[#7B6B64]">
                <li className="flex items-start gap-2">
                  <span className="text-[#BD7A50] font-bold mt-0.5">
                    1.
                  </span>
                  Te escribimos para confirmar tu pedido. Si tenés alguna duda, podés responder a ese mensaje y te ayudamos.
                </li>

                <li className="flex items-start gap-2">
                  <span className="text-[#BD7A50] font-bold mt-0.5">
                    2.
                  </span>
                  Preparamos tu bolso lo más rápido posible para que lo tengas en tus manos.
                </li>

                <li className="flex items-start gap-2">
                  <span className="text-[#BD7A50] font-bold mt-0.5">
                    3.
                  </span>
                  Te avisamos cuando esté listo. Lo enviamos o te esperamos en Borges 1975 (Palermo Soho) para que lo retires.
                </li>
              </ul>
            </motion.div>
          </>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75 }}
        >
          {isApproved ? (
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-[15px] font-normal text-[#BD7A50] hover:text-[#8C5A39] underline underline-offset-4 transition-colors"
            >
              ← Seguir comprando
            </Link>
          ) : isRejected ? (
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 text-[15px] font-normal text-[#BD7A50] hover:text-[#8C5A39] underline underline-offset-4 transition-colors"
            >
              ← Volver al checkout
            </Link>
          ) : (
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-[15px] font-normal text-[#BD7A50] hover:text-[#8C5A39] underline underline-offset-4 transition-colors"
            >
              ← Volver a la tienda
            </Link>
          )}
        </motion.div>
      </motion.div>
    </main>
  );
}