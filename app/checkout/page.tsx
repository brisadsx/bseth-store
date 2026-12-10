
"use client";

import { useState, useEffect } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { useCart, rehydrateCart } from "@/store/useCart";
import Link from "next/link";
import { formatPrice } from "@/data/products";
import { motion, AnimatePresence } from "framer-motion";

const SHIPPING_COST = 5500;
const TRANSFER_ALIAS = "bseth.co";

const PillInput = ({
  placeholder,
  type = "text",
  value,
  onChange,
  onKeyDown,
  className = "",
}: {
  placeholder: string;
  type?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  className?: string;
}) => (
  <input
    type={type}
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    onKeyDown={onKeyDown}
    className={`w-full bg-transparent border border-[#E6D8CF] rounded-full px-4 py-2.5 text-sm text-[#421A1E] outline-none focus:border-[#BD7A50] transition-colors placeholder:text-[#7B6B64]/70 ${className}`}
  />
);

export default function CheckoutPage() {
  const cart = useCart((state) => state.cart);
  const updateQuantity = useCart((state) => state.updateQuantity);
  const removeItem = useCart((state) => state.removeItem);
  const clearCart = useCart((state) => state.clearCart);

  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"mp" | "transfer" | "cash">("mp");
  const [cashOrder, setCashOrder] = useState<{
    orderNumber: string;
    total: number;
  } | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "shipping">("pickup");
  const [isMobileSummaryOpen, setIsMobileSummaryOpen] = useState(false);
  const [isAliasCopied, setIsAliasCopied] = useState(false);

  const [customer, setCustomer] = useState({
    email: "",
    name: "",
    phone: "",
    street: "",
    city: "",
    province: "C",
  });

  const [zipCode, setZipCode] = useState("");
  const [calculatedZip, setCalculatedZip] = useState("");

  useEffect(() => {
    const restoreCart = async () => {
      await rehydrateCart();
      setIsHydrated(true);
    };

    restoreCart();
  }, []);

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const discount =
    paymentMethod === "transfer"
      ? subtotal * 0.10
      : paymentMethod === "cash"
        ? subtotal * 0.15
        : 0;

  const shippingCost =
    deliveryMethod === "shipping" ? SHIPPING_COST : 0;

  const finalTotal = subtotal - discount + shippingCost;

  const getColorHex = (colorName: string) => {
    const color = colorName.toLowerCase();

    if (color.includes("negro")) return "#2a2a2a";
    if (color.includes("marron") || color.includes("marrón")) return "#543d2b";
    if (color.includes("amarillo")) return "#F5E6A3";
    if (color.includes("crema")) return "#F5F0E8";
    if (color.includes("rosa")) return "#f1d3df";

    return "#C5A882";
  };

  const updateCustomer = (field: string, value: string) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
  };

  const handleZipChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 4);

    setZipCode(cleaned);
    setCalculatedZip("");
  };

  const validateZipCode = () => {
    const cp = Number(zipCode);

    if (!/^\d{4}$/.test(zipCode) || cp < 1000 || cp > 1499) {
      setCalculatedZip("");
      setErrorMessage(
        "Por el momento realizamos envíos únicamente dentro de CABA. Ingresá un código postal válido entre 1000 y 1499."
      );
      return;
    }

    setErrorMessage("");
    setCalculatedZip(zipCode);
    setDeliveryMethod("shipping");
    setPaymentMethod("mp");
  };

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email);

  const isFormValid =
    customer.name.trim().length >= 2 &&
    isEmailValid &&
    customer.phone.trim().length >= 6 &&
    (
      deliveryMethod === "pickup" ||
      (
        customer.street.trim().length >= 3 &&
        customer.city.trim().length >= 2 &&
        calculatedZip !== "" &&
        calculatedZip === zipCode
      )
    );

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(TRANSFER_ALIAS);
      setIsAliasCopied(true);

      window.setTimeout(() => {
        setIsAliasCopied(false);
      }, 2500);
    } catch {
      setErrorMessage(
        "No pudimos copiar el alias. Seleccionalo y copialo manualmente."
      );
    }
  };

  const handleCheckout = async () => {
    setErrorMessage("");

    if (!isFormValid) {
      setErrorMessage("Revisá tus datos antes de continuar.");
      return;
    }

    if (cart.length === 0 || isLoading) return;

    setIsLoading(true);

    try {
      const customerData = {
        nombre: customer.name.trim(),
        email: customer.email.trim(),
        telefono: customer.phone.trim(),
        calle: deliveryMethod === "shipping" ? customer.street.trim() : "",
        ciudad: deliveryMethod === "shipping" ? customer.city.trim() : "",
        codigoPostal: deliveryMethod === "shipping" ? calculatedZip : "",
        provincia: deliveryMethod === "shipping" ? "C" : "",
      };

      // EFECTIVO: únicamente disponible para retiro.
      if (paymentMethod === "cash") {
        if (deliveryMethod !== "pickup") {
          throw new Error(
            "El pago en efectivo solo está disponible con retiro."
          );
        }

        const response = await fetch("/api/checkout/cash", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
            })),
            deliveryMethod: "pickup",
            customerData,
          }),
        });

        const data = await response.json();

        if (
          !response.ok ||
          !data.success ||
          !data.orderNumber ||
          !Number.isFinite(Number(data.total)) ||
          data.status !== "awaiting_cash_payment"
        ) {
          throw new Error(
            data.error ||
              "No pudimos registrar tu pedido en efectivo. Intentá nuevamente."
          );
        }

        clearCart();
        setCashOrder({
          orderNumber: data.orderNumber,
          total: Number(data.total),
        });
        setIsLoading(false);
        return;
      }

      // TRANSFERENCIA
      if (paymentMethod === "transfer") {
        const response = await fetch("/api/checkout/transfer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
            })),
            deliveryMethod,
            shippingZone:
              deliveryMethod === "shipping" ? "caba" : undefined,
            customerData,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "No pudimos registrar tu pedido. Intentá nuevamente."
          );
        }

        if (!data.whatsappUrl) {
          throw new Error(
            "El pedido fue registrado, pero no pudimos generar el enlace de WhatsApp. Contactanos para continuar."
          );
        }

        window.location.assign(data.whatsappUrl);
        return;
      }

      // MERCADO PAGO
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
          deliveryMethod,
          shippingZone:
            deliveryMethod === "shipping" ? "caba" : undefined,
          customerData,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.url) {
        throw new Error(
          data.error || "No pudimos iniciar el pago. Intentá nuevamente."
        );
      }

      window.location.assign(data.url);
    } catch (error) {
      console.error("Error iniciando checkout:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al procesar tu pedido."
      );

      setIsLoading(false);
    }
  };

  const renderOrderItems = () => (
    <div className="flex flex-col gap-6">
      {cart.map((item) => {
        const maxQuantity = Math.min(
          10,
          item.stockQuantity ?? 10
        );

        return (
          <div
            key={item.variantId}
            className="flex gap-4 items-start"
          >
            <div
              className="w-20 aspect-[3/4] rounded-lg shrink-0 border border-[#E6D8CF]"
              style={{ backgroundColor: getColorHex(item.color) }}
            />

            <div className="flex-1 min-w-0 flex flex-col pt-1">
              <p className="text-base font-bold text-[#421A1E] leading-tight">
                {item.name}
              </p>

              <p className="text-xs text-[#7B6B64] mt-1">
                Color: {item.color}
              </p>

              <p className="text-[15px] font-semibold text-[#421A1E] mt-1">
                {formatPrice(item.price * item.quantity)}
              </p>

              <div className="flex items-center gap-3 mt-3">
                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(item.variantId, item.quantity - 1)
                  }
                  disabled={item.quantity <= 1}
                  aria-label={`Disminuir cantidad de ${item.name}`}
                  className="w-8 h-8 rounded-full border border-[#E6D8CF] text-[#421A1E] hover:border-[#BD7A50] disabled:opacity-30"
                >
                  −
                </button>

                <span className="text-sm font-semibold text-[#421A1E] min-w-4 text-center">
                  {item.quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(item.variantId, item.quantity + 1)
                  }
                  disabled={item.quantity >= maxQuantity}
                  aria-label={`Aumentar cantidad de ${item.name}`}
                  className="w-8 h-8 rounded-full border border-[#E6D8CF] text-[#421A1E] hover:border-[#BD7A50] disabled:opacity-30"
                >
                  +
                </button>

                <button
                  type="button"
                  onClick={() => removeItem(item.variantId)}
                  className="ml-2 text-xs text-[#7B6B64] underline hover:text-[#BD7A50]"
                >
                  Eliminar
                </button>
              </div>

              {item.quantity >= maxQuantity && (
                <p className="text-[11px] text-[#7B6B64] mt-2">
                  Alcanzaste el máximo disponible.
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderOrderTotals = () => (
    <div className="flex flex-col gap-3 text-sm">
      <div className="flex justify-between text-[#7B6B64]">
        <span>Subtotal</span>
        <span className="font-medium text-[#421A1E]">
          {formatPrice(subtotal)}
        </span>
      </div>

      {discount > 0 && (
        <div className="flex justify-between text-[#BD7A50] font-medium">
          <span>
            {paymentMethod === "cash"
              ? "Descuento por efectivo (15%)"
              : "Descuento por transferencia (10%)"}
          </span>
          <span>-{formatPrice(discount)}</span>
        </div>
      )}

      <div className="flex justify-between text-[#7B6B64]">
        <span>Envío</span>
        <span className="font-medium text-[#421A1E]">
          {deliveryMethod === "pickup"
            ? "Gratis"
            : formatPrice(SHIPPING_COST)}
        </span>
      </div>
    </div>
  );

  if (!isHydrated) {
    return (
      <main className="min-h-screen bg-[#F6EEE9] flex items-center justify-center">
        <p className="text-[#7B6B64]">Recuperando tu carrito...</p>
      </main>
    );
  }

  if (cashOrder) {
    return (
      <main
        className="min-h-screen bg-[#F6EEE9] text-[#421A1E] flex items-center justify-center px-6 py-12"
        style={{ fontFamily: "var(--font-helvetica), sans-serif" }}
      >
        <section className="w-full max-w-xl flex flex-col items-center text-center gap-6">
          <div className="w-14 h-14 rounded-full border border-[#BD7A50] flex items-center justify-center text-2xl text-[#BD7A50]">
            ✓
          </div>

          <div className="flex flex-col gap-3">
            <p className="text-[18px] tracking-tight text-[#7B6B64]">
              Pedido registrado
            </p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              ¡Gracias por tu compra!
            </h1>
            <p className="text-sm text-[#7B6B64]">
              Tu pedido quedó pendiente de pago en efectivo.
            </p>
          </div>

          <div className="w-full border-y border-[#E6D8CF] py-6 flex flex-col gap-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-[#7B6B64]">Número de pedido</span>
              <span className="font-semibold">{cashOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between gap-4 items-center">
              <span className="text-[#7B6B64]">Total a abonar</span>
              <span className="text-2xl font-bold">
                {formatPrice(cashOrder.total)}
              </span>
            </div>
          </div>

          <div className="w-full rounded-2xl bg-[#F3E8E1] p-5 text-left flex flex-col gap-2">
            <p className="font-bold">¿Dónde retirarlo?</p>
            <p className="text-sm text-[#7B6B64]">
              Borges 1975, Palermo Soho.
            </p>
            <p className="text-sm text-[#7B6B64]">
              A partir de 48 hs hábiles. Abonás el total en efectivo al retirar.
            </p>
          </div>

          <Link
            href="/shop"
            className="w-full sm:w-auto px-8 py-3 bg-[#421A1E] text-[#FFFDFB] font-bold rounded-full hover:bg-[#8C5A39] transition-colors"
          >
            Volver a la tienda
          </Link>
        </section>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-[#F6EEE9] flex flex-col items-center justify-center gap-5 px-6">
        <p className="text-lg font-medium text-[#7B6B64]">
          Tu carrito está vacío.
        </p>

        <Link
          href="/shop"
          className="px-6 py-3 bg-[#421A1E] text-[#FFFDFB] font-bold rounded-full hover:bg-[#8C5A39] transition-colors"
        >
          Volver a la tienda
        </Link>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen bg-[#F6EEE9] text-[#421A1E] py-8 lg:py-12 px-6 md:px-12"
      style={{ fontFamily: "var(--font-helvetica), sans-serif" }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-4 lg:gap-6 mb-6 lg:mb-12">
          <Link
            href="/shop"
            className="text-[14.5px] font-medium text-[#7B6B64] hover:text-[#BD7A50] transition-colors inline-flex items-center gap-1.5 self-start"
          >
            ← Volver a la tienda
          </Link>

          <h1 className="text-3xl md:text-5xl font-bold text-[#421A1E] tracking-tight">
            Checkout
          </h1>
        </div>

        {/* Resumen mobile */}
        <div className="lg:hidden sticky top-0 z-40 bg-[#F6EEE9] -mx-6 px-6 pt-4 pb-4 border-b border-[#E6D8CF] mb-8 shadow-sm">
          <button
            type="button"
            onClick={() => setIsMobileSummaryOpen(!isMobileSummaryOpen)}
            className="w-full flex justify-between items-center text-base font-normal"
          >
            <span className="text-[#421A1E]">
              {isMobileSummaryOpen
                ? "Ocultar detalles de mi pedido"
                : "Ver detalles de mi pedido"}
            </span>

            <span className="text-xl font-bold text-[#421A1E]">
              {formatPrice(finalTotal)}
            </span>
          </button>

          <AnimatePresence>
            {isMobileSummaryOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-6 pb-2 flex flex-col gap-5">
                  {renderOrderItems()}

                  <div className="pt-4 border-t border-[#421A1E]/10">
                    {renderOrderTotals()}
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-[#E6D8CF]">
                    <span className="text-lg font-bold text-[#421A1E]">
                      Total
                    </span>

                    <span className="text-2xl font-bold text-[#421A1E]">
                      {formatPrice(finalTotal)}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col lg:flex-row gap-12 lg:gap-24">
          {/* Formulario */}
          <div className="flex-1 flex flex-col gap-10">
            {/* Contacto */}
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-[#421A1E] pb-3 border-b border-[#E6D8CF]">
                Contacto
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <PillInput
                  placeholder="Nombre"
                  value={customer.name}
                  onChange={(e) => updateCustomer("name", e.target.value)}
                />

                <PillInput
                  placeholder="Teléfono"
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => updateCustomer("phone", e.target.value)}
                />

                <div className="col-span-2 md:col-span-1">
                  <PillInput
                    placeholder="E-mail"
                    type="email"
                    value={customer.email}
                    onChange={(e) => updateCustomer("email", e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* Entrega */}
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-[#421A1E] pb-3 border-b border-[#E6D8CF]">
                Entrega
              </h2>

              <div className="flex flex-col divide-y divide-[#421A1E]/10 border-y border-[#421A1E]/10">
                {/* Envío */}
                <div className="py-4">
                  <label className="flex items-center gap-4 cursor-pointer">
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "shipping"}
                      onChange={() => {
                        setDeliveryMethod("shipping");
                        if (paymentMethod === "cash") {
                          setPaymentMethod("mp");
                        }
                      }}
                      className="accent-[#BD7A50] w-4 h-4"
                    />

                    <div className="flex-1">
                      <p className="text-base font-semibold text-[#421A1E]">
                        Envío a domicilio · CABA
                      </p>
                      <p className="text-sm text-[#7B6B64] mt-0.5">
                        Entrega estimada: 24 hs hábiles
                      </p>
                    </div>

                    <span className="text-base font-bold text-[#421A1E]">
                      {formatPrice(SHIPPING_COST)}
                    </span>
                  </label>

                  {deliveryMethod === "shipping" && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-5 flex flex-col gap-3"
                    >
                      <div className="flex gap-2">
                        <div className="w-full max-w-[180px]">
                          <PillInput
                            placeholder="Código postal"
                            value={zipCode}
                            onChange={(e) => handleZipChange(e.target.value)}
                            onKeyDown={(e) =>
                              e.key === "Enter" && validateZipCode()
                            }
                          />
                        </div>

                        <button
                          type="button"
                          onClick={validateZipCode}
                          disabled={zipCode.length !== 4}
                          className="px-6 py-2.5 bg-transparent border border-[#E6D8CF] text-[#421A1E] text-sm font-bold rounded-full hover:border-[#BD7A50] hover:text-[#BD7A50] transition-colors disabled:opacity-40 shrink-0"
                        >
                          Validar
                        </button>
                      </div>

                      <a
                        href="https://www.correoargentino.com.ar/formularios/cpa"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[13px] text-[#7B6B64] underline hover:text-[#BD7A50] transition-colors pl-2"
                      >
                        No sé mi código postal
                      </a>

                      {calculatedZip && calculatedZip === zipCode && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <PillInput
                            placeholder="Calle y número"
                            value={customer.street}
                            onChange={(e) =>
                              updateCustomer("street", e.target.value)
                            }
                          />

                          <PillInput
                            placeholder="Barrio / Ciudad"
                            value={customer.city}
                            onChange={(e) =>
                              updateCustomer("city", e.target.value)
                            }
                          />
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>

                {/* Retiro */}
                <label className="flex justify-between items-center py-4 cursor-pointer">
                  <div className="flex items-center gap-4">
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "pickup"}
                      onChange={() => setDeliveryMethod("pickup")}
                      className="accent-[#BD7A50] w-4 h-4"
                    />

                    <div>
                      <p className="text-base font-semibold text-[#421A1E]">
                        Retiro en Borges 1975, Palermo Soho
                      </p>
                      <p className="text-sm text-[#7B6B64] mt-0.5">
                        A partir de 48 hs hábiles
                      </p>
                    </div>
                  </div>

                  <span className="text-base font-bold text-[#BD7A50]">
                    Gratis
                  </span>
                </label>
              </div>
            </section>

            {/* Pago */}
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-[#421A1E] pb-3 border-b border-[#E6D8CF]">
                Pago
              </h2>

              <div className="flex flex-col divide-y divide-[#421A1E]/10 border-y border-[#421A1E]/10">
                {/* Mercado Pago */}
                <label className="flex items-center gap-4 py-5 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "mp"}
                    onChange={() => setPaymentMethod("mp")}
                    className="accent-[#BD7A50] w-4 h-4"
                  />

                  <div className="flex flex-col">
                    <span className="text-[15px] font-semibold text-[#421A1E]">
                      Tarjetas / Mercado Pago
                    </span>

                    <span className="text-sm text-[#7B6B64] mt-1 leading-relaxed">
                      Consultá los medios de pago y las cuotas disponibles al
                      continuar en Mercado Pago.
                    </span>
                  </div>
                </label>

                {/* Transferencia */}
                <label className="flex justify-between items-center gap-4 py-5 cursor-pointer">
                  <div className="flex items-center gap-4">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === "transfer"}
                      onChange={() => setPaymentMethod("transfer")}
                      className="accent-[#BD7A50] w-4 h-4"
                    />

                    <div className="flex flex-col">
                      <span className="text-[15px] font-semibold text-[#421A1E]">
                        Transferencia bancaria
                      </span>

                      <span className="text-sm text-[#7B6B64] mt-1 leading-relaxed">
                        Pagá con descuento y enviá tu comprobante por WhatsApp.
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-[#421A1E] bg-[#FDE977] px-3 py-1.5 rounded-full shadow-sm shrink-0">
                    10% OFF
                  </span>
                </label>

                {/* Efectivo: solo con retiro */}
                {deliveryMethod === "pickup" && (
                  <label className="flex justify-between items-center gap-4 py-5 cursor-pointer">
                    <div className="flex items-center gap-4">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === "cash"}
                        onChange={() => setPaymentMethod("cash")}
                        className="accent-[#BD7A50] w-4 h-4"
                      />

                      <div className="flex flex-col">
                        <span className="text-[15px] font-semibold text-[#421A1E]">
                          Efectivo al retirar
                        </span>
                        <span className="text-sm text-[#7B6B64] mt-1 leading-relaxed">
                          Aboná tu pedido al momento de retirarlo.
                        </span>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-[#421A1E] bg-[#FDE977] px-3 py-1.5 rounded-full shadow-sm shrink-0">
                      15% OFF
                    </span>
                  </label>
                )}
              </div>

              {paymentMethod === "transfer" && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col gap-4"
                >
                  <p className="text-[13px] text-[#7B6B64] leading-relaxed">
                    El descuento se aplica únicamente sobre los productos.
                    El costo de envío se mantiene sin descuento. Tu pedido
                    quedará pendiente hasta que confirmemos la recepción
                    del pago.
                  </p>

                  <div className="flex flex-col gap-4 py-5 border-y border-[#E6D8CF]">
                    <span className="text-[15px] font-semibold tracking-tight text-[#7B6B64]">
                      Alias de transferencia
                    </span>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xl sm:text-2xl font-semibold tracking-wide text-[#421A1E]">
                        {TRANSFER_ALIAS}
                      </span>

                      <button
                        type="button"
                        onClick={handleCopyAlias}
                        className="shrink-0 px-4 py-2 rounded-full border border-[#E6D8CF] text-sm font-semibold text-[#421A1E] hover:border-[#BD7A50] hover:text-[#BD7A50] transition-colors"
                      >
                        {isAliasCopied ? "Copiado ✓" : "Copiar"}
                      </button>
                    </div>

                    <p className="text-[13px] text-[#7B6B64] leading-relaxed">
                      Antes de transferir, verificá que el importe coincida
                      con el total de tu pedido.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#F3E8E1] p-4 flex flex-col gap-2">
                    <div className="flex justify-between text-sm text-[#7B6B64]">
                      <span>Productos con descuento</span>
                      <span className="font-semibold text-[#421A1E]">
                        {formatPrice(subtotal - discount)}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm text-[#7B6B64]">
                      <span>Envío</span>
                      <span className="font-semibold text-[#421A1E]">
                        {deliveryMethod === "pickup"
                          ? "Gratis"
                          : formatPrice(SHIPPING_COST)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center pt-3 mt-1 border-t border-[#421A1E]/10">
                      <span className="font-bold text-[#421A1E]">
                        Total por transferencia
                      </span>

                      <span className="text-xl font-bold text-[#421A1E]">
                        {formatPrice(finalTotal)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[13px] text-[#7B6B64] leading-relaxed">
                    Al continuar, registraremos tu pedido y abriremos
                    WhatsApp para que puedas enviar el comprobante.
                    No se confirma el pago automáticamente.
                  </p>
                </motion.div>
              )}

              {paymentMethod === "cash" && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col gap-3 rounded-2xl bg-[#F3E8E1] p-5"
                >
                  <p className="text-sm text-[#7B6B64] leading-relaxed">
                    El descuento del 15% se aplica sobre los productos.
                    El pago se realiza en efectivo al retirar tu pedido.
                  </p>
                  <div className="flex justify-between items-center pt-3 border-t border-[#421A1E]/10">
                    <span className="font-bold text-[#421A1E]">
                      Total a abonar al retirar
                    </span>
                    <span className="text-xl font-bold text-[#421A1E]">
                      {formatPrice(finalTotal)}
                    </span>
                  </div>
                  <p className="text-xs text-[#7B6B64]">
                    Retiro en Borges 1975, Palermo Soho. A partir de 48 hs hábiles.
                  </p>
                </motion.div>
              )}
            </section>

            {errorMessage && (
              <p
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
              >
                {errorMessage}
              </p>
            )}

            {/* Botón mobile */}
            <div className="lg:hidden pb-10 mt-4">
              <button
                type="button"
                onClick={handleCheckout}
                disabled={isLoading || !isFormValid || cart.length === 0}
                className="w-full py-4 bg-[#421A1E] text-[#FFFDFB] rounded-full font-bold text-lg hover:bg-[#8C5A39] transition-colors disabled:opacity-50"
              >
                {isLoading
                  ? "Procesando..."
                  : paymentMethod === "mp"
                    ? "Ir a pagar"
                    : paymentMethod === "transfer"
                      ? "Registrar pedido y enviar comprobante"
                      : "Registrar pedido"}
              </button>
            </div>
          </div>

          {/* Resumen desktop */}
          <div className="hidden lg:block w-[400px] shrink-0">
            <div className="sticky top-12">
              <h2 className="text-xl font-bold text-[#421A1E] pb-4 border-b border-[#E6D8CF] mb-6">
                Tu pedido
              </h2>

              <div className="mb-8">
                {renderOrderItems()}
              </div>

              <div className="flex flex-col gap-3 mb-6">
                {renderOrderTotals()}
              </div>

              <div className="flex justify-between items-center pt-5 border-t border-[#E6D8CF] mb-8">
                <span className="text-lg font-bold text-[#421A1E]">
                  Total
                </span>

                <span className="text-3xl font-bold text-[#421A1E]">
                  {formatPrice(finalTotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={isLoading || !isFormValid || cart.length === 0}
                className="w-full py-4 bg-[#421A1E] text-[#FFFDFB] rounded-full font-bold text-lg hover:bg-[#8C5A39] transition-colors disabled:opacity-50"
              >
                {isLoading
                  ? "Procesando..."
                  : paymentMethod === "mp"
                    ? "Ir a pagar"
                    : paymentMethod === "transfer"
                    ? "Registrar pedido y enviar comprobante"
                    : "Registrar pedido"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
