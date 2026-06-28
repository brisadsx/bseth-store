"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/utils/supabase";
import { motion, AnimatePresence } from "framer-motion";
import { products, formatPrice, type ProductVariant } from "@/data/products";
import { useCart } from "@/store/useCart";
import Link from "next/link";

const ColorSelector = ({
  variants,
  selected,
  onChange,
}: {
  variants: ProductVariant[];
  selected: ProductVariant;
  onChange: (v: ProductVariant) => void;
}) => (
  <div className="flex gap-3 items-center">
    {variants.map((v) => (
      <button
        key={v.color}
        onClick={() => onChange(v)}
        disabled={!v.stock}
        title={v.colorLabel}
        className={`
          w-6 h-6 rounded-full border-2 transition-all duration-200
          ${selected.color === v.color
            ? "border-[#421A1E] scale-110"
            : "border-transparent hover:border-[#421A1E]/30"}
          ${!v.stock ? "opacity-30 cursor-not-allowed" : "cursor-pointer"}
        `}
        style={{ backgroundColor: v.colorHex }}
      />
    ))}
  </div>
);

const ProductCard = ({ product }: { product: (typeof products)[0] }) => {
  const [selected, setSelected] = useState(product.variants[0]);
  const [added, setAdded] = useState(false);
  const [isDescOpen, setIsDescOpen] = useState(false); 
  const { addItem } = useCart();

  const handleAdd = () => {
    if (!selected.stock) return;
    addItem({
      variantId: `${product.id}-${selected.color}`,
      name: product.name,
      color: selected.color,
      price: product.price,
      priceCash: product.priceCash,
      image: selected.image,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="flex flex-col gap-4">

      {/* Imagen */}
      <div className="relative w-full aspect-[3/4] overflow-hidden rounded-sm border border-[#E6D8CF]">
        <AnimatePresence mode="wait">
          <motion.div
            key={selected.color}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
            style={{ backgroundColor: selected.colorHex }}
          />
        </AnimatePresence>

        {!selected.stock && (
          <div className="absolute inset-0 bg-[#421A1E]/50 flex items-center justify-center">
            <span className="text-[15px] font-medium tracking-tight text-[#FFFDFB]">
              Agotado
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-4 pt-1">

        {/* Nombre + precios */}
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight text-[#421A1E]">
            {product.name}
          </h2>

          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-xl font-bold text-[#421A1E]">
              {formatPrice(product.price)}
            </span>
          </div>

          <span className="text-sm text-[#BD7A50] font-medium">
            3 cuotas sin interés de {new Intl.NumberFormat("es-AR", {
              style: "currency", currency: "ARS",
              minimumFractionDigits: 2, maximumFractionDigits: 2
            }).format(product.price / 3)}
          </span>

          {/* PRECIOS CON DESCUENTO */}
          <div className="flex flex-col gap-0.5 mt-1.5">
            <span className="text-[13.5px] text-[#7B6B64]">
              <strong className="font-semibold text-[#421A1E]">{formatPrice(product.price * 0.85)}</strong>
              {" "}con Transferencia (15% OFF)
            </span>
            <span className="text-[13.5px] text-[#7B6B64]">
              <strong className="font-semibold text-[#421A1E]">{formatPrice(product.priceCash)}</strong>
              {" "}en Efectivo · Borges 1975 (Palermo Soho)
            </span>
          </div>

          <span className="text-[13px] text-[#7B6B64] flex items-center gap-1.5 mt-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/>
              <path d="M14 9h4l4 4v5c0 .6-.4 1-1 1h-2"/>
              <circle cx="7" cy="18" r="2"/>
              <circle cx="17" cy="18" r="2"/>
            </svg>
            Envío gratis superando los $150.000
          </span>
        </div>
        
        
        <div className="flex flex-col gap-2 pt-3 border-t border-[#E6D8CF]">
          <span className="text-[13px] text-[#7B6B64] font-normal tracking-relaxed">
            Color: <span className="text-[#421A1E] font-light">{selected.colorLabel || selected.color}</span>
          </span>
          <ColorSelector variants={product.variants} selected={selected} onChange={setSelected} />
        </div>
        
        
        <motion.button
          onClick={handleAdd}
          disabled={!selected.stock || added}
          whileTap={{ scale: 0.98 }}
          className={`
            w-full py-3.5 text-md font-normal tracking-relaxed rounded-sm
            transition-all duration-300
            ${added
              ? "bg-[#BD7A50] text-[#FFFDFB]"
              : selected.stock
                ? "bg-[#421A1E] text-[#FFFDFB] hover:bg-[#8C5A39]"
                : "bg-[#E6D8CF]/60 text-[#7B6B64] cursor-not-allowed"}
          `}
        >
          {added ? "¡Agregado!" : selected.stock ? "Agregar al carrito" : "Agotado"}
        </motion.button>

        
        {product.description && (
          <>
            <p className="hidden md:block text-[13px] text-[#7B6B64] font-light leading-relaxed mt-2 border-t border-[#E6D8CF]/50 pt-4 whitespace-pre-line">
              {product.description}
            </p>

            <div className="md:hidden mt-1 border-t border-[#E6D8CF]/50 pt-2">
              <button
                type="button"
                onClick={() => setIsDescOpen(!isDescOpen)}
                className="w-full flex justify-between items-center text-[14px] font-normal text-[#421A1E] py-2"
              >
                Ver descripción
                <svg className={`w-4 h-4 transition-transform duration-300 ${isDescOpen ? "rotate-180" : ""}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              <AnimatePresence>
                {isDescOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <p className="text-[13px] text-[#7B6B64] font-light leading-relaxed mt-1 pb-2 whitespace-pre-line">
                      {product.description}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}
        
      </div>
    </div>
  );
};

const CartButton = () => {
  const { getCount } = useCart();
  const count = getCount();
  if (count === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-6 right-6 z-50"
    >
      <Link
        href="/checkout"
        className="flex items-center gap-3 bg-[#421A1E] text-[#FFFDFB] px-5 py-3 rounded-full font-norm medium text-[15px] shadow-md hover:bg-[#8C5A39] transition-colors duration-300"
      >
        <span>Ver carrito</span>
        <span className="w-5 h-5 rounded-full bg-[#FDE977] text-[#421A1E] text-[13px] flex items-center justify-center font-norm medium">
          {count}
        </span>
      </Link>
    </motion.div>
  );
};

export default function ShopPage() {
  
  const [liveProducts, setLiveProducts] = useState(products);
  const [isLoadingStock, setIsLoadingStock] = useState(true);

  useEffect(() => {
    const fetchStock = async () => {
      try {
      
        const { data: dbProducts, error } = await supabase
          .from("productos")
          .select("id, stock");

        if (error) {
          console.error("Error cargando stock:", error);
          setIsLoadingStock(false);
          return;
        }

        
        if (dbProducts) {
          const updatedProducts = products.map((product) => {
            
            const updatedVariants = product.variants.map((variant) => {
              
              const variantId = `${product.id}-${variant.color}`;
              
             
              const dbMatch = dbProducts.find((dbItem) => dbItem.id === variantId);
              
             
              const hasStock = dbMatch ? dbMatch.stock > 0 : false;
              
              return { ...variant, stock: hasStock };
            });

            return { ...product, variants: updatedVariants };
          });

          setLiveProducts(updatedProducts);
        }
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
        <h1 className="text-5xl md:text-6xl font-bold tracking-tighter mb-2">Shop</h1>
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