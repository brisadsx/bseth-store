
"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#421A1E] focus-visible:ring-offset-2";

const navLink = `text-[#421A1E] text-sm md:text-[19px] tracking-tighter leading-none pointer-events-auto underline decoration-transparent hover:text-[#BD7A50] hover:decoration-[#BD7A50] underline-offset-4 transition-colors duration-300 ${focusRing}`;

const highlights = [
  {
    title: "Hecho a mano",
    text: "Cada bolso se confecciona a mano, en pequeñas cantidades y prestando atención a cada detalle.",
  },
  {
    title: "Envíos a CABA",
    text: "Recibí tu Bseth en CABA. Conocé el costo de envío al finalizar tu compra.",
  },
  {
    title: "Retiro en Palermo Soho",
    text: "También podés retirar tu pedido sin costo en Borges 1975, Palermo Soho.",
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <main style={{ fontFamily: "var(--font-helvetica), sans-serif" }}>
      {/* HERO */}
      <section className="relative flex flex-col md:flex-row h-screen w-full">
        {/* Mobile: logo y menú */}
        <Link
          href="/"
          aria-label="Bseth, ir al inicio"
          className={`md:hidden absolute left-8 top-8 z-50 h-9 w-[145px] ${focusRing}`}
        >
          <Image
            src="/images/bsethlogo2.png"
            alt="Bseth Logo"
            fill
            className="object-contain object-left"
            priority
          />
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          className={`md:hidden absolute right-3.5 top-[26px] z-50 flex h-11 w-11 flex-col items-center justify-center gap-[6px] ${focusRing}`}
        >
          <span className="block h-[2px] w-6 bg-[#F6EEE9]" />
          <span className="block h-[2px] w-6 bg-[#F6EEE9]" />
          <span className="block h-[2px] w-6 bg-[#F6EEE9]" />
        </button>

        {/* Menú mobile */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="menu-mobile"
              role="dialog"
              aria-modal="true"
              aria-label="Menú"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="md:hidden fixed inset-0 z-[100] flex flex-col bg-[#F6EEE9] px-6 pb-4 pt-[26px]"
            >
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
                className={`-mr-2.5 ml-auto flex h-11 w-11 items-center justify-center text-[#421A1E] ${focusRing}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
              </button>

              <nav className="flex flex-1 flex-col justify-center gap-6">
                <Link
                  href="#about"
                  onClick={() => setMenuOpen(false)}
                  className={`text-[#421A1E] text-5xl tracking-tighter leading-none transition-colors hover:text-[#BD7A50] ${focusRing}`}
                >
                  (Sobre Bseth)
                </Link>

                <Link
                  href="/shop"
                  onClick={() => setMenuOpen(false)}
                  className={`text-[#421A1E] text-5xl tracking-tighter leading-none transition-colors hover:text-[#BD7A50] ${focusRing}`}
                >
                  (Shop)
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Panel izquierdo: fotografía y presentación */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full bg-[#BD7A50] relative flex items-end justify-start overflow-hidden">
          <Image
            src="/images/fotoprinc.jpeg"
            alt="Bolso Bseth"
            fill
            className="object-cover"
          />

          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#421A1E]/70 to-transparent"
          />

          <div className="relative z-10 p-6 md:p-12 max-w-[520px]">
            <h1 className="text-[#F6EEE9] text-3xl md:text-6xl font-medium tracking-tighter leading-[0.95]">
              Practicidad y estilo para acompañarte todos los días.
            </h1>

            <p className="mt-3 md:mt-5 text-[#F6EEE9]/90 text-sm md:text-lg tracking-tight leading-snug max-w-[380px]">
              Bolsos hechos a mano, con diseños pensados para tu día a día y detalles que llevan un mensaje especial.
            </p>

            <Link
              href="/shop"
              className={`mt-5 md:mt-8 inline-flex items-center rounded-full bg-[#FDE977] px-6 py-3 text-sm md:text-base font-medium text-[#421A1E] transition hover:brightness-95 focus-visible:ring-offset-[#421A1E] ${focusRing}`}
            >
              Ver la colección
            </Link>
          </div>
        </div>

        {/* Panel derecho: composición de productos */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full bg-[#F6EEE9] relative flex flex-col items-center justify-center p-8">
          <div className="absolute top-6 md:top-10 w-full md:h-[200px] px-6 md:px-12 hidden md:flex items-center justify-between z-50 pointer-events-none">
            <Link href="#about" className={navLink}>
              (Sobre Bseth)
            </Link>

            <Link href="/shop" className={navLink}>
              (Shop)
            </Link>
          </div>

          <Link
            href="/"
            aria-label="Bseth, ir al inicio"
            className="hidden md:flex absolute left-1/2 -translate-x-1/2 top-8 w-[150px] h-[200px] items-center justify-center z-40"
          >
            <Image
              src="/images/bsethlogo2.png"
              alt="Bseth Logo"
              fill
              className="object-contain"
              priority
            />
          </Link>

          <div className="relative mx-auto mt-6 md:mt-8 w-full max-w-[390px] md:max-w-[680px] aspect-square">

            {/* BOLSO PRINCIPAL — protagonista */}
            <div className="absolute inset-0 m-auto w-[50%] h-[50%] md:w-[50%] md:h-[50%] z-20">
              <Image
                src="/images/accprincipal.jpeg"
                alt="Bolso principal Bseth"
                fill
                priority
                className="object-contain drop-shadow-2xl transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>

            {/* ACCESORIO SUPERIOR IZQUIERDO */}
            <div className="absolute top-[16%] left-[13%] w-[42%] h-[42%] md:top-[16%] md:left-[15%] md:w-[40%] md:h-[40%] z-20 -rotate-6">
              <Image
                src="/images/acc1.jpeg"
                alt="Accesorio Bseth"
                fill
                className="object-contain drop-shadow-lg transition-transform duration-500 hover:scale-110 hover:-rotate-3"
              />
            </div>

            {/* ACCESORIO SUPERIOR DERECHO */}
            <div className="absolute top-[22%] right-[23%] w-[25%] h-[31%] md:top-[20%] md:right-[24%] md:w-[24%] md:h-[31%] z-20 rotate-6">
              <Image
                src="/images/acc2.jpeg"
                alt="Detalle Bseth"
                fill
                className="object-contain drop-shadow-lg transition-transform duration-500 hover:scale-110 hover:rotate-3"
              />
            </div>

            {/* ACCESORIO INFERIOR IZQUIERDO */}
            <div className="absolute bottom-[12%] left-[13%] w-[38%] h-[33%] md:bottom-[12%] md:left-[15%] md:w-[35%] md:h-[31%] z-30 -rotate-3">
              <Image
                src="/images/acc3.jpeg"
                alt="Complemento Bseth"
                fill
                className="object-contain drop-shadow-xl transition-transform duration-500 hover:scale-110 hover:rotate-2"
              />
            </div>

            {/* ACCESORIO INFERIOR DERECHO */}
            <div className="absolute bottom-[15%] right-[26%] w-[19%] h-[25%] md:bottom-[15%] md:right-[27%] md:w-[18%] md:h-[25%] z-30 rotate-6">
              <Image
                src="/images/acc4.jpeg"
                alt="Detalle Bseth"
                fill
                className="object-contain drop-shadow-lg transition-transform duration-500 hover:scale-110 hover:rotate-3"
              />
            </div>

          </div>
        </div>
      </section>

      {/* SOBRE BSETH */}
      <section
        id="about"
        className="min-h-screen w-full relative flex items-center justify-center overflow-hidden bg-[#FDE977] py-20 md:py-24"
      >
        <div
          aria-hidden="true"
          className="absolute text-[#FFFDFB] w-[120vw] h-[120vw] md:w-[60vw] md:h-[60vw] opacity-80 animate-[spin_60s_linear_infinite] motion-reduce:animate-none"
        >
          <svg
            viewBox="0 0 100 100"
            fill="currentColor"
            className="w-full h-full"
          >
            <circle cx="50" cy="20" r="18" />
            <circle cx="80" cy="40" r="18" />
            <circle cx="68" cy="75" r="18" />
            <circle cx="32" cy="75" r="18" />
            <circle cx="20" cy="40" r="18" />
            <circle cx="50" cy="50" r="24" />
          </svg>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative z-10 text-center max-w-md md:max-w-2xl px-6"
        >
          <p className="text-[#421A1E] text-2xl md:text-4xl font-medium tracking-tighter leading-[0.95]">
            Los pequeños detalles también pueden transmitir algo grande.
          </p>

          <p className="mt-5 text-[#421A1E]/80 text-base md:text-lg tracking-tight leading-[1.3]">
            En Bseth creamos bolsos a mano, combinando practicidad,
            funcionalidad y estilo para acompañarte en tu día a día.
          </p>

          <p className="mt-4 text-[#421A1E]/80 text-base md:text-lg tracking-tight leading-[1.3]">
            Cada pieza lleva un detalle especial y un mensaje que refleja
            aquello en lo que creemos y que queremos compartir. Nos gusta
            pensar que un bolso puede ser mucho más que algo que llevás con
            vos: también puede transmitir un poquito de lo que nos inspira.
          </p>

          <Link
            href="/shop"
            className={`mt-8 inline-flex items-center rounded-full border border-[#421A1E] px-6 py-3 text-sm md:text-base text-[#421A1E] transition-colors hover:bg-[#421A1E] hover:text-[#FDE977] ${focusRing}`}
          >
            Conocé los modelos
          </Link>
        </motion.div>
      </section>

      {/* INFO + CTA FINAL */}
      <section className="min-h-screen w-full bg-[#FFFDFB] flex flex-col justify-center px-4 md:px-12 lg:px-20 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl"
        >
          <h2 className="text-[#421A1E] text-4xl md:text-6xl font-medium tracking-tighter leading-[0.95]">
            Elegí tu favorito. Nosotras nos ocupamos del resto.
          </h2>

          <p className="mt-5 text-[#756a6a] text-base md:text-lg tracking-tight leading-[1.3] max-w-xl">
            Encontrá el modelo que va con vos, elegí cómo recibirlo y completá
            tu compra en pocos pasos.
          </p>
        </motion.div>

        <div className="mt-14 md:mt-20 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 border-t border-[#421A1E]/15 pt-10">
          {highlights.map((item) => (
            <div key={item.title}>
              <h3 className="text-[#421A1E] text-xl md:text-2xl font-medium tracking-tighter">
                {item.title}
              </h3>

              <p className="mt-3 text-[#756a6a] tracking-tight leading-[1.3]">
                {item.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 md:mt-24 flex flex-col gap-6 rounded-3xl bg-[#F6EEE9] p-8 md:p-12 md:flex-row md:items-center md:justify-between">
          <p className="text-[#421A1E] text-2xl md:text-4xl font-medium tracking-tighter leading-tight max-w-lg">
            Un bolso para acompañarte en cada momento.
          </p>

          <Link
            href="/shop"
            className={`inline-flex w-fit items-center rounded-full bg-[#421A1E] px-8 py-4 text-base font-medium text-[#FDE977] transition hover:bg-[#BD7A50] hover:text-[#FFFDFB] ${focusRing}`}
          >
            Descubrí la colección
          </Link>
        </div>
      </section>
    </main>
  );
}
