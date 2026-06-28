"use client";

import { useCart } from "@/store/useCart";
import { useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/data/products";
import { motion, AnimatePresence } from "framer-motion";

interface ShippingRate {
  carrier: string;
  serviceDescription: string;
  deliveryEstimate: string;
  totalPrice: number | string;
}


const PillInput = ({ 
  placeholder, type = "text", value, onChange, onKeyDown, className = ""
}: { 
  placeholder: string; type?: string; value?: string; onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void; onKeyDown?: (e: React.KeyboardEvent) => void; className?: string;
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


const PillSelect = ({ 
  value, onChange, className = "", children 
}: { 
  value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; className?: string; children: React.ReactNode;
}) => (
  <div className={`relative w-full ${className}`}>
    <select
      value={value}
      onChange={onChange}
      className="w-full bg-transparent border border-[#E6D8CF] rounded-full px-4 py-2.5 text-sm text-[#421A1E] outline-none focus:border-[#BD7A50] transition-colors appearance-none cursor-pointer"
    >
      {children}
    </select>
    {/* Flechita personalizada */}
    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#7B6B64]">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 9 6 6 6-6"/>
      </svg>
    </div>
  </div>
);

export default function CheckoutPage() {
  const { cart, getTotal } = useCart();
  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"mp" | "cash" | "transfer">("cash"); 
  const [isMobileSummaryOpen, setIsMobileSummaryOpen] = useState(false);

  const [customer, setCustomer] = useState({ 
  email: "", 
  name: "", 
  phone: "", 
  street: "", 
  city: "", 
  province: "C" 
});

  const [zipCode, setZipCode] = useState("");
  const [calculatedZip, setCalculatedZip] = useState("");
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);
  const [isLoadingRates, setIsLoadingRates] = useState(false);
  const [selectedShippingId, setSelectedShippingId] = useState<string>("pickup");

  const [coupon, setCoupon] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [showCouponInput, setShowCouponInput] = useState(false);

  const calculateShipping = async () => {
    if (!zipCode || zipCode.length < 4) return;
    setIsLoadingRates(true);
    try {
      const res = await fetch("/api/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destinationZip: zipCode, cartItems: cart }),
      });
      const data = await res.json();
      if (data.data && data.data.length > 0) setShippingRates(data.data);
      setCalculatedZip(zipCode);
      const cpNum = parseInt(zipCode, 10);
      
      let detectedProvince = customer.province;
      
      if (cpNum >= 1000 && cpNum <= 1499) detectedProvince = "C";
      else if (
        (cpNum >= 1500 && cpNum <= 1999) || 
        (cpNum >= 2900 && cpNum <= 2999) || 
        (cpNum >= 6000 && cpNum <= 6299) || 
        (cpNum >= 6400 && cpNum <= 7999) || 
        (cpNum >= 8000 && cpNum <= 8199)
      ) detectedProvince = "B"; 
      else if ((cpNum >= 2000 && cpNum <= 2799) || (cpNum >= 3000 && cpNum <= 3099)) detectedProvince = "S"; 
      else if ((cpNum >= 2800 && cpNum <= 2899) || (cpNum >= 3100 && cpNum <= 3299)) detectedProvince = "E"; 
      else if (cpNum >= 3300 && cpNum <= 3399) detectedProvince = "N"; 
      else if (cpNum >= 3400 && cpNum <= 3499) detectedProvince = "W"; 
      else if (cpNum >= 3500 && cpNum <= 3599) detectedProvince = "H"; 
      else if (cpNum >= 3600 && cpNum <= 3699) detectedProvince = "P"; 
      else if (cpNum >= 4000 && cpNum <= 4199) detectedProvince = "T"; 
      else if (cpNum >= 4200 && cpNum <= 4399) detectedProvince = "G"; 
      else if (cpNum >= 4400 && cpNum <= 4599) detectedProvince = "A";
      else if (cpNum >= 4600 && cpNum <= 4699) detectedProvince = "Y"; 
      else if (cpNum >= 4700 && cpNum <= 4799) detectedProvince = "K";
      else if ((cpNum >= 5000 && cpNum <= 5299) || (cpNum >= 5800 && cpNum <= 5999)) detectedProvince = "X"; 
      else if (cpNum >= 5300 && cpNum <= 5399) detectedProvince = "F";
      else if (cpNum >= 5400 && cpNum <= 5499) detectedProvince = "J"; 
      else if (cpNum >= 5500 && cpNum <= 5699) detectedProvince = "M"; 
      else if (cpNum >= 5700 && cpNum <= 5799) detectedProvince = "D"; 
      else if (cpNum >= 6300 && cpNum <= 6399) detectedProvince = "L"; 
      else if (cpNum >= 8300 && cpNum <= 8399) detectedProvince = "Q"; 
      else if (cpNum >= 8400 && cpNum <= 8599) detectedProvince = "R";
      else if (cpNum >= 9000 && cpNum <= 9299) detectedProvince = "U"; 
      else if (cpNum >= 9400 && cpNum <= 9405) detectedProvince = "Z";
      else if (cpNum >= 9410 && cpNum <= 9499) detectedProvince = "V"; 
      
      
      setCustomer(prev => ({ ...prev, province: detectedProvince }));

      if (cpNum >= 1000 && cpNum <= 1499) { setSelectedShippingId("moto_caba"); setPaymentMethod("mp"); }
      else if (cpNum >= 1500 && cpNum <= 1999) { setSelectedShippingId("moto_gba"); setPaymentMethod("mp"); }
      else if (data.data && data.data.length > 0) { setSelectedShippingId(data.data[0].serviceDescription); setPaymentMethod("mp"); }
    } catch (err) { console.error(err); }
    finally { setIsLoadingRates(false); }
  };

  const handleApplyCoupon = async () => {
    if (!coupon) return;
    try {
      const res = await fetch("/api/coupon", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: coupon }) });
      const data = await res.json();
      if (data.valid) { setCouponDiscount(total * (data.discountPercentage / 100)); }
      else { alert(data.error || "Cupón inválido"); setCouponDiscount(0); }
    } catch { alert("Error al validar el cupón"); }
  };

  const total = getTotal(); 
  const freeShippingThreshold = 150000;
  const isFreeShipping = total >= freeShippingThreshold;

  let shippingCost = 0;
  let deliveryMethod: "pickup" | "moto" | "mail" = "pickup";
  if (!isFreeShipping) {
    if (selectedShippingId === "moto_caba") { shippingCost = 4500; deliveryMethod = "moto"; }
    else if (selectedShippingId === "moto_gba") { shippingCost = 6500; deliveryMethod = "moto"; }
    else if (selectedShippingId !== "pickup") {
      const activeRate = shippingRates.find(r => r.serviceDescription === selectedShippingId);
      if (activeRate) { shippingCost = Number(activeRate.totalPrice); deliveryMethod = "mail"; }
    }
  } else {
    if (selectedShippingId === "moto_caba" || selectedShippingId === "moto_gba") deliveryMethod = "moto";
    else if (selectedShippingId !== "pickup") deliveryMethod = "mail";
  }

  // Descuentos según método de pago
  const transferDiscount = total * 0.15; // 15% OFF en Transferencia
  const cashDiscount = cart.reduce((acc, item) => acc + ((item.price - item.priceCash) * item.quantity), 0); // ~20% OFF en Efectivo

  const finalTotal = total + shippingCost - couponDiscount;
  const finalTotalTransfer = finalTotal - transferDiscount;
  const finalTotalCash = finalTotal - cashDiscount;

  // Helper para saber qué total mostrar según lo que eligió
  const getActiveTotal = () => {
    if (paymentMethod === "cash") return finalTotalCash;
    if (paymentMethod === "transfer") return finalTotalTransfer;
    return finalTotal;
  };

  const getColorHex = (colorName: string) => {
    const n = colorName.toLowerCase();
    if (n.includes("negro")) return "#2a2a2a";
    if (n.includes("marron") || n.includes("marrón")) return "#543d2b";
    if (n.includes("amarillo")) return "#F5E6A3";
    if (n.includes("crema")) return "#F5F0E8";
    if (n.includes("rosa")) return "#f1d3df";
    return "#C5A882";
  };

  const handleCheckout = async () => {
    if (paymentMethod === "cash" || paymentMethod === "transfer") {
      const orderDetails = cart.map(i => `${i.quantity}x ${i.name} (${i.color})`).join("%0A");
      let text = "";

      if (paymentMethod === "cash") {
        text = `Hola Brisa! Soy ${customer.name}. Quiero confirmar mi pedido:%0A%0A${orderDetails}%0A%0AEntrega: Punto de encuentro (Borges 1975, Palermo Soho)%0AMedio de pago: Efectivo (20% OFF)%0ATotal a pagar: ${formatPrice(finalTotalCash)}%0A%0AMi email es: ${customer.email}`;
      } else {
        const deliveryText = selectedShippingId === "pickup" ? "Punto de encuentro (Borges 1975, Palermo Soho)" : selectedShippingId === "moto_caba" ? "Moto CABA a domicilio" : selectedShippingId === "moto_gba" ? "Moto GBA a domicilio" : "Envío por Andreani";
        text = `Hola Brisa! Soy ${customer.name}. Quiero confirmar mi pedido:%0A%0A${orderDetails}%0A%0AEntrega: ${deliveryText}%0AMedio de pago: Transferencia Bancaria (15% OFF)%0ATotal a pagar: ${formatPrice(finalTotalTransfer)}%0A%0AMi email es: ${customer.email}%0A%0A¡Espero los datos de tu cuenta para transferir!`;
      }

      window.open(`https://wa.me/5491162651748?text=${text}`, "_blank");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          items: cart, 
          shipping: shippingCost,
          customerData: {
            nombre: customer.name,
            email: customer.email,
            telefono: customer.phone,
            calle: customer.street,
            ciudad: customer.city,
            codigoPostal: calculatedZip,
            provincia: customer.province
          }
        })
      });
      
      const data = await response.json();
      
      if (data.url) { 
        window.location.assign(data.url); 
      } else { 
        setIsLoading(false); 
      }
    } catch (error) {
      console.error(error);
      setIsLoading(false);
    }
  };

  const isFormValid = 
  customer.name.trim() !== "" && 
  customer.email.trim() !== "" && 
  customer.phone.trim() !== "" &&
  (selectedShippingId === "pickup" || (customer.street.trim() !== "" && customer.city.trim() !== ""));

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-[#F6EEE9] flex flex-col items-center justify-center gap-5 px-6">
        <p className="text-lg font-medium text-[#7B6B64]">Tu carrito está vacío.</p>
        <Link href="/shop" className="px-6 py-3 bg-[#421A1E] text-[#FFFDFB] font-bold rounded-full hover:bg-[#8C5A39] transition-colors">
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

        {/* Header simple */}
        <div className="flex flex-col gap-4 lg:gap-6 mb-6 lg:mb-12">
          <Link href="/shop" className="text-[14.5px] font-medium text-[#7B6B64] hover:text-[#BD7A50] transition-colors inline-flex items-center gap-1.5 self-start">
            ← Volver a la tienda
          </Link>
          <h1 className="text-3xl md:text-5xl font-bold text-[#421A1E] tracking-tight">Checkout</h1>
        </div>

       
        <div className="lg:hidden sticky top-0 z-40 bg-[#F6EEE9] -mx-6 px-6 pt-4 pb-4 border-b border-[#E6D8CF] mb-8 shadow-sm">
          <button
            type="button"
            onClick={() => setIsMobileSummaryOpen(!isMobileSummaryOpen)}
            className="w-full flex justify-between items-center text-base font-normal"
          >
            <span className="text-[#421A1E] flex items-center gap-2">
              <svg className={`w-4 h-4 transition-transform ${isMobileSummaryOpen ? "rotate-180" : ""}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
              {isMobileSummaryOpen ? "Ocultar detalles de mi pedido" : "Ver detalles de mi pedido"}
            </span>
            <span className="text-xl font-bold text-[#421A1E]">
              {formatPrice(getActiveTotal())}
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
                  {cart.map(item => (
                    <div key={item.variantId} className="flex gap-4 items-start">
                      <div className="w-16 aspect-[3/4] rounded-lg shrink-0 border border-[#E6D8CF]" style={{ backgroundColor: getColorHex(item.color) }} />
                      <div className="flex flex-col pt-1">
                        <p className="text-base font-bold text-[#421A1E] leading-tight">{item.name}</p>
                        <p className="text-base font-semibold text-[#421A1E] mt-1">
                          {formatPrice(paymentMethod === "cash" ? item.priceCash * item.quantity : paymentMethod === "transfer" ? (item.price * 0.85) * item.quantity : item.price * item.quantity)}
                        </p>
                        <p className="text-xs text-[#7B6B64] mt-1.5">
                          Color: {item.color} <br/> Cantidad: {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Subtotales Mobile */}
                  <div className="pt-4 border-t border-[#421A1E]/10 flex flex-col gap-2 text-sm text-[#7B6B64]">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-medium text-[#421A1E]">{formatPrice(paymentMethod === "cash" ? total - cashDiscount : paymentMethod === "transfer" ? total - transferDiscount : total)}</span>
                    </div>
                    {couponDiscount > 0 && (
                      <div className="flex justify-between text-[#BD7A50] font-medium">
                        <span>Cupón</span>
                        <span>-{formatPrice(couponDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between"><span>Envío</span><span className="font-medium text-[#421A1E]">{deliveryMethod === "pickup" || isFreeShipping ? "Gratis" : formatPrice(shippingCost)}</span></div>
                  </div>

                  {/* Total dentro del dropdown */}
                  <div className="flex justify-between items-center pt-4 border-t border-[#E6D8CF]">
                    <span className="text-lg font-bold text-[#421A1E]">Total</span>
                    <span className="text-2xl font-bold text-[#421A1E]">
                      {formatPrice(getActiveTotal())}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Cupón Mobile */}
        <div className="lg:hidden mb-8 border-b border-[#E6D8CF] pb-8">
          {!showCouponInput ? (
            <button
              type="button"
              onClick={() => setShowCouponInput(true)}
              className="w-full flex justify-between items-center text-[14.5px] font-normal text-[#421A1E] hover:text-[#BD7A50] transition-colors"
            >
              Agregar cupón de descuento
              <span className="text-xl font-light leading-none">+</span>
            </button>
          ) : (
            <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="relative w-full">
              <input
                type="text"
                placeholder="Código de cupón"
                value={coupon}
                onChange={e => setCoupon(e.target.value)}
                className="w-full bg-transparent border border-[#E6D8CF] rounded-full pl-5 pr-12 py-3.5 text-sm text-[#421A1E] outline-none focus:border-[#BD7A50] transition-colors placeholder:text-[#7B6B64]/70"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="absolute right-1.5 top-1.5 bottom-1.5 aspect-square bg-[#421A1E] text-[#FFFDFB] rounded-full flex items-center justify-center hover:bg-[#8C5A39] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </button>
            </motion.div>
          )}
        </div>

        {/* Layout principal en Desktop */}
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-24">

          {/* Columna izquierda: Formulario */}
          <div className="flex-1 flex flex-col gap-10">

            {/* Datos de contacto */}
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-[#421A1E] pb-3 border-b border-[#E6D8CF]">Contacto</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <PillInput placeholder="Nombre" value={customer.name} onChange={e => setCustomer({ ...customer, name: e.target.value })} className="col-span-1" />
                <PillInput placeholder="Teléfono" type="tel" value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })} className="col-span-1" />
                <div className="col-span-2 md:col-span-1">
                  <PillInput placeholder="E-mail" type="email" value={customer.email} onChange={e => setCustomer({ ...customer, email: e.target.value })} />
                </div>
              </div>
            </section>

            {/* Entrega */}
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-[#421A1E] pb-3 border-b border-[#E6D8CF]">Entrega</h2>

              <div className="mb-2">
                {calculatedZip ? (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-[#7B6B64]">Código postal: <strong className="text-[#421A1E] text-base">{calculatedZip}</strong></span>
                    <button type="button" onClick={() => { setCalculatedZip(""); setShippingRates([]); setSelectedShippingId("pickup"); setPaymentMethod("cash"); }} className="text-sm font-semibold text-[#BD7A50] hover:text-[#8C5A39] underline transition-colors pl-2">
                      Cambiar
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <div className="w-full max-w-[180px]">
                        <PillInput
                          placeholder="Código postal"
                          value={zipCode}
                          onChange={e => setZipCode(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && calculateShipping()}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={calculateShipping}
                        disabled={isLoadingRates || zipCode.length < 4}
                        className="px-6 py-2.5 bg-transparent border border-[#E6D8CF] text-[#421A1E] text-sm font-bold rounded-full hover:border-[#BD7A50] hover:text-[#BD7A50] transition-colors disabled:opacity-40 shrink-0"
                      >
                        {isLoadingRates ? "..." : "Calcular"}
                      </button>
                    </div>
                    <a href="https://www.correoargentino.com.ar/formularios/cpa" target="_blank" rel="noreferrer" className="text-[13px] text-[#7B6B64] underline hover:text-[#BD7A50] transition-colors pl-2">
                      No sé mi CP
                    </a>
                  </div>
                )}
              </div>

              <div className="flex flex-col divide-y divide-[#421A1E]/10 border-y border-[#421A1E]/10">
                {calculatedZip && parseInt(calculatedZip, 10) >= 1000 && parseInt(calculatedZip, 10) <= 1499 && (
                  <label className="flex justify-between items-center py-4 cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <input type="radio" name="shipping" checked={selectedShippingId === "moto_caba"} onChange={() => { setSelectedShippingId("moto_caba"); setPaymentMethod("transfer"); }} className="accent-[#BD7A50] w-4 h-4" />
                      <div>
                        <p className="text-base font-norm bold text-[#421A1E] transition-colors">Moto CABA · 24hs hábiles</p>
                        <p className="text-sm text-[#7B6B64] mt-0.5">Envío express a domicilio</p>
                      </div>
                    </div>
                    <span className="text-base font-bold text-[#421A1E]">{isFreeShipping ? "Gratis" : formatPrice(4500)}</span>
                  </label>
                )}

                {calculatedZip && parseInt(calculatedZip, 10) >= 1500 && parseInt(calculatedZip, 10) <= 1999 && (
                  <label className="flex justify-between items-center py-4 cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <input type="radio" name="shipping" checked={selectedShippingId === "moto_gba"} onChange={() => { setSelectedShippingId("moto_gba"); setPaymentMethod("transfer"); }} className="accent-[#BD7A50] w-4 h-4" />
                      <div>
                        <p className="text-base font-norm bold text-[#421A1E] transition-colors">Moto GBA · 24-48hs hábiles</p>
                        <p className="text-sm text-[#7B6B64] mt-0.5">Envío express a domicilio</p>
                      </div>
                    </div>
                    <span className="text-base font-bold text-[#421A1E]">{isFreeShipping ? "Gratis" : formatPrice(6500)}</span>
                  </label>
                )}

                {shippingRates.map((rate, i) => (
                  <label key={i} className="flex justify-between items-center py-4 cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <input type="radio" name="shipping" checked={selectedShippingId === rate.serviceDescription} onChange={() => { setSelectedShippingId(rate.serviceDescription); setPaymentMethod("transfer"); }} className="accent-[#BD7A50] w-4 h-4" />
                      <div>
                        <p className="text-base font-norm bold text-[#421A1E] transition-colors">Andreani · {rate.deliveryEstimate}</p>
                        <p className="text-sm text-[#7B6B64] mt-0.5">{rate.serviceDescription}</p>
                      </div>
                    </div>
                    <span className="text-base font-bold text-[#421A1E]">{isFreeShipping ? "Gratis" : formatPrice(Number(rate.totalPrice))}</span>
                  </label>
                ))}

                <label className="flex justify-between items-center py-4 cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <input type="radio" name="shipping" checked={selectedShippingId === "pickup"} onChange={() => { setSelectedShippingId("pickup"); setPaymentMethod("cash"); }} className="accent-[#BD7A50] w-4 h-4" />
                    <div>
                      <p className="text-base font-norm bold text-[#421A1E] transition-colors">Retiro en Borges 1975, Palermo Soho</p>
                      <p className="text-sm text-[#7B6B64] mt-0.5">A partir de 48hs hábiles</p>
                    </div>
                  </div>
                  <span className="text-base font-bold text-[#BD7A50]">Gratis</span>
                </label>
              </div>

              {selectedShippingId !== "pickup" && calculatedZip && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-2">
                  <div className="sm:col-span-5">
                    <PillInput 
                      placeholder="Calle y número" 
                      value={customer.street} 
                      onChange={e => setCustomer({...customer, street: e.target.value})} 
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <PillInput 
                      placeholder="Ciudad / Barrio" 
                      value={customer.city} 
                      onChange={e => setCustomer({...customer, city: e.target.value})} 
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <PillSelect
                      value={customer.province}
                      onChange={e => setCustomer({...customer, province: e.target.value})}
                    >
                      <option value="C">Capital Federal</option>
                      <option value="B">Buenos Aires</option>
                      <option value="X">Córdoba</option>
                      <option value="S">Santa Fe</option>
                      <option value="M">Mendoza</option>
                      <option value="K">Catamarca</option>
                      <option value="H">Chaco</option>
                      <option value="U">Chubut</option>
                      <option value="W">Corrientes</option>
                      <option value="E">Entre Ríos</option>
                      <option value="P">Formosa</option>
                      <option value="Y">Jujuy</option>
                      <option value="L">La Pampa</option>
                      <option value="F">La Rioja</option>
                      <option value="N">Misiones</option>
                      <option value="Q">Neuquén</option>
                      <option value="R">Río Negro</option>
                      <option value="A">Salta</option>
                      <option value="J">San Juan</option>
                      <option value="D">San Luis</option>
                      <option value="Z">Santa Cruz</option>
                      <option value="G">S. del Estero</option>
                      <option value="V">T. del Fuego</option>
                      <option value="T">Tucumán</option>
                    </PillSelect>
                  </div>
                </motion.div>
              )}
            </section>

            {/* Medios de Pago */}
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-[#421A1E] pb-3 border-b border-[#E6D8CF]">Pago</h2>
              
              <div className="flex flex-col divide-y divide-[#421A1E]/10 border-y border-[#421A1E]/10">
                
                {deliveryMethod !== "pickup" && (
                  <>
                    <label className="flex items-center gap-4 py-5 cursor-pointer group">
                      <input type="radio" name="payment" checked={paymentMethod === "mp"} onChange={() => setPaymentMethod("mp")} className="accent-[#BD7A50] w-4 h-4" />
                      <div className="flex flex-col">
                        <span className="text-[15px] font-semibold text-[#421A1E] transition-colors">Tarjetas / Mercado Pago</span>
                        <span className="text-sm text-[#7B6B64] mt-1 leading-relaxed">Débito, Crédito, Pago Fácil o Rapipago. <br className="hidden sm:block"/>Hasta 3 cuotas sin interés.</span>
                      </div>
                    </label>

                    <label className="flex items-center gap-4 py-5 cursor-pointer group">
                      <div className="flex justify-between w-full items-center">
                        <div className="flex items-center gap-4">
                          <input type="radio" name="payment" checked={paymentMethod === "transfer"} onChange={() => setPaymentMethod("transfer")} className="accent-[#BD7A50] w-4 h-4" />
                          <div className="flex flex-col">
                            <span className="text-[15px] font-semibold text-[#421A1E] transition-colors">Transferencia Bancaria</span>
                            <span className="text-sm text-[#7B6B64] mt-1 leading-relaxed">Coordinás el pago directo por WhatsApp.</span>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#421A1E] bg-[#FDE977] px-3 py-1.5 rounded-full shadow-sm">15% OFF</span>
                      </div>
                    </label>
                  </>
                )}

                {deliveryMethod === "pickup" ? (
                  <label className="flex justify-between items-center py-5 cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <input type="radio" name="payment" checked={paymentMethod === "cash"} onChange={() => setPaymentMethod("cash")} className="accent-[#BD7A50] w-4 h-4" />
                      <div className="flex flex-col">
                        <span className="text-[15px] font-norm bold text-[#421A1E] transition-colors">En efectivo</span>
                        <span className="text-sm text-[#7B6B64] mt-1">Pagás al retirar</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#421A1E] bg-[#FDE977] px-3 py-1.5 rounded-full shadow-sm">20% OFF</span>
                  </label>
                ) : (
                  <div className="py-5">
                    <p className="text-[13px] text-[#7B6B64]">El descuento del 20% en efectivo está disponible solo para retiros en el punto de encuentro.</p>
                  </div>
                )}
                
              </div>
            </section>

            
            <div className="lg:hidden pb-10 mt-4">
              <button
                onClick={handleCheckout}
                disabled={isLoading || !isFormValid}
                className="w-full py-4 bg-[#421A1E] text-[#FFFDFB] rounded-full font-bold text-lg hover:bg-[#8C5A39] transition-colors disabled:opacity-50"
              >
                {isLoading ? "Procesando..." : paymentMethod === "mp" ? "Ir a pagar" : "Confirmar pedido"}
              </button>
            </div>

          </div>

        
          <div className="hidden lg:block w-[400px] shrink-0">
            <div className="sticky top-12">

              <h2 className="text-xl font-bold text-[#421A1E] pb-4 border-b border-[#E6D8CF] mb-6">Tu pedido</h2>

            
              <div className="flex flex-col gap-6 mb-8">
                {cart.map(item => (
                  <div key={item.variantId} className="flex gap-5 items-start">
                    <div className="w-20 aspect-[3/4] rounded-lg shrink-0 border border-[#E6D8CF]" style={{ backgroundColor: getColorHex(item.color) }} />
                    <div className="flex flex-col pt-1">
                      <p className="text-base font-bold text-[#421A1E] leading-tight">{item.name}</p>
                      <p className="text-[15px] font-semibold text-[#421A1E] mt-1.5">
                        {formatPrice(paymentMethod === "cash" ? item.priceCash * item.quantity : paymentMethod === "transfer" ? (item.price * 0.85) * item.quantity : item.price * item.quantity)}
                      </p>
                      <p className="text-xs text-[#7B6B64] mt-2">
                        Color: {item.color} <br/> Cantidad: {item.quantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cupón Desktop */}
              <div className="mb-6 pb-6 border-b border-[#E6D8CF]">
                {!showCouponInput ? (
                  <button
                    type="button"
                    onClick={() => setShowCouponInput(true)}
                    className="w-full flex justify-between items-center text-[14.5px] font-normal text-[#421A1E] hover:text-[#BD7A50] transition-colors"
                  >
                    Agregar cupón de descuento
                    <span className="text-xl font-light leading-none">+</span>
                  </button>
                ) : (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="relative w-full">
                    <input
                      type="text"
                      placeholder="Código de cupón"
                      value={coupon}
                      onChange={e => setCoupon(e.target.value)}
                      className="w-full bg-transparent border border-[#E6D8CF] rounded-full pl-5 pr-12 py-3.5 text-sm text-[#421A1E] outline-none focus:border-[#BD7A50] transition-colors placeholder:text-[#7B6B64]/70"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="absolute right-1.5 top-1.5 bottom-1.5 aspect-square bg-[#421A1E] text-[#FFFDFB] rounded-full flex items-center justify-center hover:bg-[#8C5A39] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                    </button>
                  </motion.div>
                )}
              </div>

              {/* Barra envío gratis */}
              {!isFreeShipping && (
                <div className="mb-6 pb-6 border-b border-[#E6D8CF]">
                  <p className="text-[14px] text-[#7B6B64] mb-2">
                    Te faltan <strong className="text-[#421A1E]">{formatPrice(freeShippingThreshold - total)}</strong> para envío gratis
                  </p>
                  <div className="w-full h-1.5 bg-[#E6D8CF] rounded-full overflow-hidden">
                    <div className="h-full bg-[#BD7A50] transition-all duration-500 rounded-full" style={{ width: `${Math.min((total / freeShippingThreshold) * 100, 100)}%` }} />
                  </div>
                </div>
              )}

              {/* Totales */}
              <div className="flex flex-col gap-3 mb-6 text-sm">
                <div className="flex justify-between text-[#7B6B64]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#421A1E]">{formatPrice(paymentMethod === "cash" ? total - cashDiscount : paymentMethod === "transfer" ? total - transferDiscount : total)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#BD7A50] font-medium">
                    <span>Cupón</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#7B6B64]">
                  <span>Envío</span>
                  <span className="font-medium text-[#421A1E]">{deliveryMethod === "pickup" || isFreeShipping ? "Gratis" : formatPrice(shippingCost)}</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-5 border-t border-[#E6D8CF] mb-8">
                <span className="text-lg font-bold text-[#421A1E]">Total</span>
                <span className="text-3xl font-bold text-[#421A1E]">
                  {formatPrice(getActiveTotal())}
                </span>
              </div>

              <button
                onClick={handleCheckout}
                disabled={isLoading || !isFormValid}
                className="w-full py-4 bg-[#421A1E] text-[#FFFDFB] rounded-full font-bold text-lg hover:bg-[#8C5A39] transition-colors disabled:opacity-50"
              >
                {isLoading ? "Procesando..." : paymentMethod === "mp" ? "Ir a pagar" : "Confirmar pedido"}
              </button>

            </div>
          </div>

        </div>
      </div>
    </main>
  );
}