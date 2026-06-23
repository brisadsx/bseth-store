// data/products.ts

export interface ProductVariant {
  color: string;
  colorLabel: string;
  colorHex: string;
  image: string;
  linkMP: string;
  stock: boolean;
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
    price: 62000,
    priceCash: 49600,
    description: `Bolso Cass: funcionalidad y estilo en un solo bolso.

Es el bolso perfecto para quienes buscan practicidad sin sacrificar diseño. Su interior semi impermeable protege tus pertenencias y facilita la limpieza, ideal para el uso diario.

Este bolso cuenta con gran capacidad + cierre externo para mayor seguridad y varios compartimientos pensados para mantener todo en orden:
· Portabotella para hasta 1 litro, ideal para evitar derrames, guardar el mate usado, entre otros.
· Portallave con gancho, para tener tus llaves siempre a mano.
· Separación interna que ayuda a organizar tus cosas.
· Bolsillo interno con cierre, perfecto para objetos pequeños.

Además, su correa regulable te permite usarlo como morral o cartera, adaptándose a tu estilo y necesidad del momento.
Diseñado para acompañarte con estilo y funcionalidad en cada momento.`,
    variants: [
      { color: "amarillo-pastel", colorLabel: "Amarillo Pastel", colorHex: "#F5E6A3", image: "/images/bolso-grande-amarillo.jpg", linkMP: "", stock: true },
      { color: "negro", colorLabel: "Negro", colorHex: "#1A1A1A", image: "/images/bolso-grande-negro.jpg", linkMP: "", stock: true },
      { color: "crema", colorLabel: "Crema", colorHex: "#F5F0E8", image: "/images/bolso-grande-crema.jpg", linkMP: "", stock: true },
    ],
  },
  {
    id: "bolso-chico",
    name: "Bolso Chico",
    price: 37000,
    priceCash: 29600,
    description: `Podés usarla como bandolera, cartera, bolso de mano o al hombro 

Tiene cierre externo + un bolsillo externo con cierre.
Y lo mejor: un cierre que rodea todo el bolso y permite ampliar su capacidad! Ideal para llevar muchas cositas :)

Además, su interior es impermeable y cuenta con:
· Separador
· Bolsillo para auriculares
· Bolsillo para labial
· Portallaves 

Medidas:
Alto: 15cm
Ancho: 27cm
Profundidad sin expandir la capacidad: 3cm
Profundidad al expandir la capacidad: 7cm

Al ser de producción artesanal las medidas pueden variar unos cm / Se recomienda lavar la prenda a mano.`,
    variants: [
      { color: "marron", colorLabel: "Marrón", colorHex: "#7B4F2E", image: "/images/bolso-chico-marron.jpg", linkMP: "", stock: true },
      { color: "negro", colorLabel: "Negro", colorHex: "#1A1A1A", image: "/images/bolso-chico-negro.jpg", linkMP: "", stock: true },
      { color: "crema", colorLabel: "Crema", colorHex: "#F5F0E8", image: "/images/bolso-chico-crema.jpg", linkMP: "", stock: true },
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