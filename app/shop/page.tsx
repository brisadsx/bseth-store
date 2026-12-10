
"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/app/utils/supabase";
import { motion, AnimatePresence } from "framer-motion";
import {
  products,
  formatPrice,
  type Product,
  type ProductVariant,
} from "@/data/products";
import { useCart, rehydrateCart } from "@/store/useCart";
import Link from "next/link";

// Visor 3D: se carga únicamente en el navegador.
const Bag3DViewer = dynamic(
  () => import("./Bag3DViewer"),
  { ssr: false }
);

// Información complementaria de cada producto.
type ProductInfoSection = {
  id: string;
  title: string;
  content: string;
};

type ProductInfo = {
  summary: string;
  sections: ProductInfoSection[];
};

const PRODUCT_INFO: Record<string, ProductInfo> = {
  "bolso-grande": {
    summary:
      "Espacio, organización y comodidad. Un bolso amplio pensado para acompañarte todos los días.",

    sections: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Un diseño versátil que combina capacidad y funcionalidad. Su interior está organizado para que puedas llevar tus pertenencias de manera práctica, mientras que su correa regulable permite usarlo como morral o cartera.",
      },
      {
        id: "materiales",
        title: "Materiales",
        content:
          "Exterior de corderoy e interior semi-impermeable, pensado para proteger tus pertenencias y facilitar la limpieza.",
      },
      {
        id: "medidas",
        title: "Medidas",
        content:
          "Ancho: 40 cm\nAlto: 35 cm\nProfundidad: 8 cm\n\nCorrea regulable: de 30 a 60 cm de largo total.",
      },
      {
        id: "capacidad",
        title: "Qué entra",
        content:
          "Cuenta con espacio para tus objetos cotidianos, notebook y un compartimento portabotella con capacidad de hasta 1 litro. También tiene espacios interiores para mantener tus pertenencias organizadas.",
      },
      {
        id: "detalles",
        title: "Detalles",
        content:
          "• Cierre externo.\n• Portabotella de hasta 1 litro.\n• Separador interno.\n• Bolsillo interior con cierre.\n• Portallaves con gancho.\n• Correa regulable.\n• Se puede usar como morral o cartera.",
      },
    ],
  },

  "bolso-chico": {
    summary:
      "Compacto y versátil, con espacio expansible para adaptarse a tus planes y acompañarte a todos lados.",

    sections: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Un bolso compacto que se adapta a distintos momentos del día. Su cierre perimetral expansible permite ampliar su profundidad cuando necesitás más espacio. Podés llevarlo de distintas maneras según tu estilo y comodidad.",
      },
      {
        id: "materiales",
        title: "Materiales",
        content:
          "Exterior de gabardina e interior impermeable, pensado para proteger tus pertenencias.",
      },
      {
        id: "medidas",
        title: "Medidas",
        content:
          "Ancho: 27 cm\nAlto: 15 cm\nProfundidad expansible: de 3 a 7 cm.",
      },
      {
        id: "capacidad",
        title: "Qué entra",
        content:
          "Tiene compartimentos específicos para organizar tus esenciales, incluyendo un bolsillo para auriculares y otro para algo chico. Su fuelle expansible permite ganar profundidad cuando lo necesitás.",
      },
      {
        id: "detalles",
        title: "Detalles",
        content:
          "• Cierre perimetral expansible.\n• Bolsillo externo.\n• Separador interno.\n• Bolsillo para auriculares.\n• Bolsillo para algo chico.\n• Portallaves integrado.\n• Correa regulable.\n• Se puede usar como bandolera, cartera, bolso de mano o al hombro.",
      },
    ],
  },
};

const ColorSelector = ({
  variants,
  selected,
  onChange,
}: {
  variants: ProductVariant[];
  selected: ProductVariant;
  onChange: (variant: ProductVariant) => void;
}) => (
  <div className="flex gap-3 items-center">
    {variants.map((variant) => (
      <button
        key={variant.color}
        type="button"
        onClick={() => onChange(variant)}
        disabled={!variant.stock}
        title={`${variant.colorLabel}${variant.stock ? ` · ${variant.stockQuantity} disponibles` : " · Agotado"}`}
        aria-label={`${variant.colorLabel}${variant.stock ? "" : " - Agotado"}`}
        aria-pressed={selected.color === variant.color}
        className={`
          w-6 h-6 rounded-full border-2 transition-all duration-200
          ${
            selected.color === variant.color
              ? "border-[#421A1E] scale-110"
              : "border-transparent hover:border-[#421A1E]/30"
          }
          ${
            !variant.stock
              ? "opacity-30 cursor-not-allowed"
              : "cursor-pointer"
          }
        `}
        style={{ backgroundColor: variant.colorHex }}
      />
    ))}
  </div>
);

const ProductAccordion = ({
  productId,
  info,
}: {
  productId: string;
  info: ProductInfo;
}) => {
  const [openSection, setOpenSection] = useState<string | null>(null);

  return (
    <div className="mt-2 border-t border-[#E6D8CF]/70 pt-4">
      {/* Mini descripción siempre visible */}
      <p className="text-[13px] text-[#7B6B64] font-light leading-[1.2] mb-5">
        {info.summary}
      </p>

      {/* Secciones desplegables */}
      <div className="border-t border-[#E6D8CF]/70">
        {info.sections.map((section) => {
          const isOpen = openSection === section.id;
          const panelId = `${productId}-${section.id}`;

          return (
            <div
              key={section.id}
              className="border-b border-[#E6D8CF]/70"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() =>
                  setOpenSection(isOpen ? null : section.id)
                }
                className="w-full flex items-center justify-between gap-4 py-4 text-left group"
              >
                <span className="text-[14px] font-normal tracking-tight text-[#421A1E] group-hover:text-[#8C5A39] transition-colors">
                  {section.title}
                </span>

                <span
                  className="text-[19px] font-light text-[#7B6B64] leading-none"
                  aria-hidden="true"
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    key={section.id}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{
                      height: { duration: 0.25 },
                      opacity: { duration: 0.2 },
                    }}
                    className="overflow-hidden"
                  >
                    <p className="text-[12.5px] text-[#7B6B64] font-light leading-[1.4] whitespace-pre-line pb-4 pr-5">
                      {section.content}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ProductCard = ({ product }: { product: Product }) => {
  const [selected, setSelected] = useState(product.variants[0]);
  const [added, setAdded] = useState(false);
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);

  const { addItem } = useCart();

  useEffect(() => {
    if (!showPaymentDetails) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowPaymentDetails(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showPaymentDetails]);

  const productInfo = PRODUCT_INFO[product.id];

  const handleAdd = () => {
    if (!selected.stock) return;

    const wasAdded = addItem({
      variantId: `${product.id}-${selected.color}`,
      name: product.name,
      color: selected.color,
      price: product.price,
      priceCash: product.priceCash,
      image: selected.image,
      stockQuantity: selected.stockQuantity ?? 0,
    });

    if (!wasAdded) return;

    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Visor 3D */}
      <div className="relative w-full aspect-[3/4] overflow-hidden rounded-sm border border-[#E6D8CF] bg-[#F6EEE9]">
        <div className="absolute inset-0">
          <Bag3DViewer
            productId={product.id as "bolso-grande" | "bolso-chico"}
            color={selected.colorHex}
            label={product.name}
          />
        </div>

        {!selected.stock && (
          <div className="absolute inset-0 z-10 bg-[#421A1E]/50 flex items-center justify-center">
            <span className="text-[15px] font-medium tracking-tight text-[#FFFDFB]">
              Agotado
            </span>
          </div>
        )}
      </div>

      {/* Información */}
      <div className="flex flex-col gap-4 pt-1">
        {/* Nombre y precio */}
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight text-[#421A1E]">
            {product.name}
          </h2>

          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-xl font-bold text-[#421A1E]">
              {formatPrice(product.price)}
            </span>
          </div>

          {/* Precio con transferencia */}
          <div className="flex flex-col gap-0.5 mt-1.5">
            <span className="text-[13.5px] text-[#7B6B64]">
              <strong className="font-semibold text-[#421A1E]">
                {formatPrice(Math.round(product.price * 0.9))}
              </strong>{" "}
              con transferencia (10% OFF)
            </span>
          </div>

          {/* Precio en efectivo */}
          <div className="flex flex-col gap-0.5 mt-1.0">
            <span className="text-[13.5px] text-[#7B6B64]">
              <strong className="font-semibold text-[#421A1E]">
                {formatPrice(Math.round(product.price * 0.85))}
              </strong>{" "}
              en efectivo (15% OFF)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowPaymentDetails(true)}
            aria-haspopup="dialog"
            className="self-start mt-1 text-[12.5px] text-[#421A1E] underline underline-offset-4 decoration-[#BD7A50] hover:text-[#8C5A39] transition-colors"
          >
            Ver detalles de pago
          </button>

          {/* Opciones de entrega */}
          <div className="flex flex-col gap-1.5 mt-3 text-[13px] text-[#7B6B64]">
            <span className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11" />
                <path d="M14 9h4l4 4v5c0 .6-.4 1-1 1h-2" />
                <circle cx="7" cy="18" r="2" />
                <circle cx="17" cy="18" r="2" />
              </svg>
              Envíos en CABA: {formatPrice(5500)}
            </span>

            <span className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              Retiro gratuito: Borges 1975, Palermo Soho
            </span>
          </div>
        </div>

        {/* Selector de color */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[#E6D8CF]">
          <span className="text-[13px] text-[#7B6B64] font-normal tracking-relaxed">
            Color:{" "}
            <span className="text-[#421A1E] font-light">
              {selected.colorLabel || selected.color}
            </span>
          </span>

          <ColorSelector
            variants={product.variants}
            selected={selected}
            onChange={setSelected}
          />

          {selected.stock && (
            <span className="text-xs text-[#7B6B64]">
              {selected.stockQuantity} unidades disponibles
            </span>
          )}
        </div>

        {/* Agregar al carrito */}
        <motion.button
          type="button"
          onClick={handleAdd}
          disabled={!selected.stock || added}
          whileTap={{ scale: 0.98 }}
          className={`
            w-full py-3.5 text-md font-normal tracking-relaxed rounded-sm
            transition-all duration-300
            ${
              added
                ? "bg-[#BD7A50] text-[#FFFDFB]"
                : selected.stock
                  ? "bg-[#421A1E] text-[#FFFDFB] hover:bg-[#8C5A39]"
                  : "bg-[#E6D8CF]/60 text-[#7B6B64] cursor-not-allowed"
            }
          `}
        >
          {added
            ? "¡Agregado!"
            : selected.stock
              ? "Agregar al carrito"
              : "Agotado"}
        </motion.button>

        {/* Ficha descriptiva con acordeón */}
        {productInfo && (
          <ProductAccordion
            productId={product.id}
            info={productInfo}
          />
        )}
      </div>

      {/* Modal de medios de pago */}
      {showPaymentDetails && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1E1515]/65"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowPaymentDetails(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-details-title"
            className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#FFFDFB] text-[#421A1E] md:h-auto md:max-h-[90dvh] md:max-w-[760px] md:shadow-2xl"
          >
            {/* Encabezado */}
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E6D8CF] px-5 py-4 sm:px-8 sm:py-5">
              <div className="flex flex-col gap-0.5">

                <h3
                  id="payment-details-title"
                  className="text-[21px] font-medium tracking-tight sm:text-[24px]"
                >
                  Medios de pago
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowPaymentDetails(false)}
                aria-label="Cerrar medios de pago"
                className="flex h-9 w-9 shrink-0 items-center justify-center text-[27px] font-light text-[#7B6B64] transition-colors hover:text-[#421A1E]"
              >
                ×
              </button>
            </header>

            {/* Contenido */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-8 sm:py-6">
              {/* Mercado Pago */}
              <article className="border border-[#E6D8CF] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-[16px] font-semibold">
                      Mercado Pago
                    </h4>
                    <p className="mt-1 text-[12px] text-[#7B6B64]">
                      Pagá online de forma segura.
                    </p>
                  </div>
                  <span className="text-[15px] tracking-tight text-[#7B6B64]">
                    Precio regular
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-[30px] font-semibold tracking-tight sm:text-[34px]">
                    {formatPrice(product.price)}
                  </span>

                </div>

                <p className="mt-2 text-[12px] leading-relaxed text-[#7B6B64]">
                  Las opciones de financiación disponibles se informan al
                  continuar con Mercado Pago.
                </p>
              </article>

              {/* Transferencia y efectivo */}
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <article className="flex flex-col border border-[#E6D8CF] bg-white p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-[15px] font-semibold leading-snug">
                      Transferencia bancaria
                    </h4>
                    <span className="shrink-0 text-[11px] font-semibold text-[#8C5A39]">
                      10% OFF
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] text-[#7B6B64]">
                    Disponible con envío o retiro.
                  </p>

                  <p className="mt-5 text-[29px] font-semibold tracking-tight">
                    {formatPrice(Math.round(product.price * 0.9))}
                  </p>

                  <p className="mt-1 text-[11px] text-[#7B6B64]">
                    Ahorrás{" "}
                    {formatPrice(
                      product.price - Math.round(product.price * 0.9)
                    )}
                  </p>
                </article>

                <article className="flex flex-col border border-[#E6D8CF] bg-white p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-[15px] font-semibold leading-snug">
                      Efectivo
                    </h4>
                    <span className="shrink-0 text-[11px] font-semibold text-[#8C5A39]">
                      15% OFF
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] text-[#7B6B64]">
                    Solo para retiro presencial.
                  </p>

                  <p className="mt-5 text-[29px] font-semibold tracking-tight">
                    {formatPrice(Math.round(product.price * 0.85))}
                  </p>

                  <p className="mt-1 text-[11px] text-[#7B6B64]">
                    Ahorrás{" "}
                    {formatPrice(
                      product.price - Math.round(product.price * 0.85)
                    )}
                  </p>

                  <p className="mt-4 border-t border-[#E6D8CF] pt-3 text-[12px] leading-relaxed text-[#7B6B64]">
                    Pagás al retirar en Borges 1975, Palermo Soho.
                  </p>
                </article>
              </div>

              {/* Información de entrega */}
              <div className="mt-4 border-t border-[#E6D8CF] pt-4">
                <p className="text-[12px] leading-[1.3] text-[#7B6B64]">
                  Los descuentos se aplican únicamente sobre el precio de los
                  productos, sin incluir el envío. El envío en CABA cuesta{" "}
                  {formatPrice(5500)} y se abona completo. El retiro en Borges
                  1975, Palermo Soho, es gratuito.
                </p>
              </div>
            </div>

            {/* Acción inferior */}
            <footer className="shrink-0 border-t border-[#E6D8CF] bg-[#FFFDFB] px-5 py-3 sm:px-8 sm:py-4">
              <button
                type="button"
                onClick={() => setShowPaymentDetails(false)}
                className="w-full bg-[#421A1E] px-5 py-3 text-[13px] font-medium tracking-tight text-[#FFFDFB] transition-colors hover:bg-[#8C5A39]"
              >
                Volver al producto
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};

const CartButton = () => {
  const count = useCart((state) =>
    state.cart.reduce((total, item) => total + item.quantity, 0)
  );

  if (count === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-6 right-6 z-50"
    >
      <Link
        href="/checkout"
        className="flex items-center gap-3 bg-[#421A1E] text-[#FFFDFB] px-5 py-3 rounded-full font-normal text-[15px] shadow-md hover:bg-[#8C5A39] transition-colors duration-300"
      >
        <span>Ver carrito</span>

        <span className="w-5 h-5 rounded-full bg-[#FDE977] text-[#421A1E] text-[13px] flex items-center justify-center font-normal">
          {count}
        </span>
      </Link>
    </motion.div>
  );
};

export default function ShopPage() {
  const [liveProducts, setLiveProducts] = useState<Product[]>(products);
  const [isLoadingStock, setIsLoadingStock] = useState(true);

  useEffect(() => {
    rehydrateCart();
  }, []);

  useEffect(() => {
    const fetchStock = async () => {
      try {
        const { data: dbProducts, error } = await supabase
          .from("productos")
          .select("id, stock");

        if (error) {
          console.error("Error cargando stock:", error);

          setLiveProducts(
            products.map((product) => ({
              ...product,
              variants: product.variants.map((variant) => ({
                ...variant,
                stock: false,
                stockQuantity: 0,
              })),
            }))
          );

          return;
        }

        const updatedProducts: Product[] = products.map((product) => {
          const updatedVariants = product.variants.map((variant) => {
            const variantId = `${product.id}-${variant.color}`;

            const dbMatch = dbProducts?.find(
              (dbItem) => dbItem.id === variantId
            );

            const stockQuantity = Number(dbMatch?.stock ?? 0);

            return {
              ...variant,
              stock: stockQuantity > 0,
              stockQuantity,
            };
          });

          return {
            ...product,
            variants: updatedVariants,
          };
        });

        setLiveProducts(updatedProducts);
      } catch (err) {
        console.error("Falla al intentar leer Supabase:", err);
      } finally {
        setIsLoadingStock(false);
      }
    };

    fetchStock();
  }, []);

  return (
    <main
      className="min-h-screen bg-[#F6EEE9] text-[#421A1E] px-6 md:px-12 py-20"
      style={{ fontFamily: "var(--font-helvetica), sans-serif" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl mx-auto mb-14"
      >
        <h1 className="text-5xl md:text-6xl font-bold tracking-tighter mb-2">
          Shop
        </h1>

        <p className="text-[#7B6B64] text-[16px] leading-relaxed">
          Bolsos que combinan estilo y funcionalidad, pensados para tu día a día
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-16"
      >
        {isLoadingStock ? (
          <p className="col-span-1 sm:col-span-2 text-center text-[#7B6B64]">
            Actualizando stock...
          </p>
        ) : (
          liveProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))
        )}
      </motion.div>

      <CartButton />
    </main>
  );
}
