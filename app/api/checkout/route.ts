import { NextRequest, NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";

const client = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN!,
});

export async function POST(req: NextRequest) {
  try {
    
    const { items, shipping, customerData } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Carrito vacío" }, { status: 400 });
    }

    const proto = req.headers.get("x-forwarded-proto") || "http";
    const host = req.headers.get("host") || "localhost:3000";
    const baseUrl = `${proto}://${host}`;

    const shippingCost = Number(shipping) || 0;

    const isLocalhost = host.includes("localhost");

    const preference = new Preference(client);

    const response = await preference.create({
      body: {
        items: items.map((item: {
          name: string;
          color: string;
          price: number;
          quantity: number;
        }) => ({
          title: `${item.name} — ${item.color}`,
          unit_price: Number(item.price),
          quantity: Number(item.quantity),
          currency_id: "ARS",
        })),

        ...(shippingCost > 0 && {
          shipments: {
            mode: "not_specified",
            cost: shippingCost,
          },
        }),

        payment_methods: {
          installments: 3,
        },

        back_urls: {
          success: `${baseUrl}/success`,
          failure: `${baseUrl}/checkout`,
          pending: `${baseUrl}/success`, 
        },

        notification_url: "https://renderer-blaming-establish.ngrok-free.dev/api/webhooks/mercadopago",
        
        ...(!isLocalhost && { auto_return: "approved" }), 

        metadata: {
          cliente_nombre: customerData?.nombre || "",
          cliente_email: customerData?.email || "",
          cliente_telefono: customerData?.telefono || "",
          calle: customerData?.calle || "",
          ciudad: customerData?.ciudad || "",
          codigo_postal: customerData?.codigoPostal || "",
          provincia: customerData?.provincia || "C",

          productos: JSON.stringify(items.map((item: { variantId: string; quantity: number }) => ({
            variantId: item.variantId, 
            quantity: item.quantity    
          })))
        }
      },
    });

    const url = response.sandbox_init_point || response.init_point;

    if (!url) {
      return NextResponse.json(
        { error: "MercadoPago no devolvió una URL de pago" },
        { status: 500 }
      );
    }

    return NextResponse.json({ url });

  } catch (error) {
    console.error("MercadoPago error:", error);
    return NextResponse.json(
      { error: "No se pudo generar el link de pago" },
      { status: 500 }
    );
  }
}