
export interface ProductVariant {
  color: string;
  colorLabel: string;
  colorHex: string;
  image: string;
  linkMP: string;
  stock: boolean;
  stockQuantity?: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;       
  priceCash: number;   
  description: string;
  variants: ProductVariant[];
}

export const products: Product[] = [
  {
    id: "bolso-grande",
    name: "Bolso Grande",
    price: 66000,
    priceCash: 66000,
    description: `Bolso Grande: funcionalidad y estilo en armonía

El aliado perfecto para tu día a día. Diseñado para quienes buscan practicidad sin sacrificar el diseño, combina una gran capacidad de guardado con un interior semi-impermeable que protege tus cosas y se limpia sin esfuerzo.

Tiene un cierre externo para mayor seguridad y compartimientos pensados para mantener el orden de forma natural:

Portabotella de hasta 1 litro, ideal para evitar derrames o guardar el mate.
Portallaves con gancho para tenerlas siempre a mano.
Separador interno que organiza el espacio de forma eficiente.
Bolsillo interior con cierre para tus objetos pequeños.

Gracias a su correa regulable, podés usarlo como morral o cartera. Un diseño versátil que se adapta a tu ritmo y te acompaña en cada movimiento.`,
    variants: [
      { color: "amarillo-pastel", colorLabel: "Amarillo Pastel", colorHex: "#F5E6A3", image: "/images/bolso-grande-amarillo.jpg", linkMP: "", stock: true },
      { color: "negro", colorLabel: "Negro", colorHex: "#1A1A1A", image: "/images/bolso-grande-negro.jpg", linkMP: "", stock: true },
      { color: "bordo", colorLabel: "Bordo", colorHex: "#5d163b", image: "/images/bolso-grande-bordo.jpg", linkMP: "", stock: true },
    ],
  },
  {
    id: "bolso-chico",
    name: "Bolso Chico",
    price: 50000,
    priceCash: 50000,
    description: `Bolso Chico: versatilidad y espacio en armonía

El aliado perfecto para tu día a día. Diseñado para adaptarse a tus planes, combina un diseño compacto con un cierre perimetral expansible que amplía su capacidad para cuando necesitás llevar más cosas. 

Tiene un cierre externo con bolsillo para mayor seguridad y un interior impermeable pensado para mantener el orden de forma natural:

Portallaves integrado para tenerlas siempre a mano.
Separador interno que organiza el espacio de forma eficiente.
Bolsillo especial para tus auriculares.
Bolsillo dedicado para tu labial favorito.

Gracias a su correa regulable, podés usarlo como bandolera, cartera, bolso de mano o al hombro. Un diseño versátil que se adapta a tu ritmo y te acompaña en cada movimiento. `,
    variants: [
      { color: "marron", colorLabel: "Marrón", colorHex: "#7B4F2E", image: "/images/bolso-chico-marron.jpg", linkMP: "", stock: true },
      { color: "negro", colorLabel: "Negro", colorHex: "#1A1A1A", image: "/images/bolso-chico-negro.jpg", linkMP: "", stock: true },
      { color: "crema", colorLabel: "Crema", colorHex: "#ede5d8", image: "/images/bolso-chico-crema.jpg", linkMP: "", stock: true },
    ],
  },
];

export const formatPrice = (price: number): string =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(price);

export const getProductById = (id: string): Product | undefined =>
  products.find((p) => p.id === id);