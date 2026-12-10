
import { NextRequest, NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { supabaseAdmin } from "@/app/utils/supabaseAdmin";

const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

if (!accessToken) {
  throw new Error("Falta MERCADOPAGO_ACCESS_TOKEN");
}

const client = new MercadoPagoConfig({ accessToken });

interface CheckoutItem {
  variantId: string;
  quantity: number;
}

interface CustomerData {
  nombre: string;
  email: string;
  telefono: string;
  calle?: string;
  ciudad?: string;
  codigoPostal?: string;
  provincia?: string;
}

interface CheckoutBody {
  items: CheckoutItem[];
  deliveryMethod: "shipping" | "pickup";
  shippingZone?: string;
  customerData: CustomerData;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CheckoutBody;

    const {
      items,
      deliveryMethod,
      shippingZone,
      customerData,
    } = body;

    // 1. Validar los datos básicos.
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "El carrito está vacío." },
        { status: 400 }
      );
    }

    if (
      !customerData?.nombre?.trim() ||
      !customerData?.email?.trim() ||
      !customerData?.telefono?.trim()
    ) {
      return NextResponse.json(
        { error: "Completá tus datos de contacto." },
        { status: 400 }
      );
    }

    if (!["shipping", "pickup"].includes(deliveryMethod)) {
      return NextResponse.json(
        { error: "Método de entrega inválido." },
        { status: 400 }
      );
    }

    if (
      deliveryMethod === "shipping" &&
      (!customerData.calle?.trim() ||
        !customerData.ciudad?.trim() ||
        !customerData.codigoPostal?.trim() ||
        !shippingZone)
    ) {
      return NextResponse.json(
        { error: "Faltan los datos de envío." },
        { status: 400 }
      );
    }

    // 2. Validar y agrupar las variantes del carrito.
    const quantities = new Map<string, number>();

    for (const item of items) {
      if (
        typeof item.variantId !== "string" ||
        !item.variantId.trim() ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      ) {
        return NextResponse.json(
          { error: "Hay productos o cantidades inválidas." },
          { status: 400 }
        );
      }

      const current = quantities.get(item.variantId) ?? 0;
      const next = current + item.quantity;

      if (next > 10) {
        return NextResponse.json(
          { error: "La cantidad máxima por variante es 10." },
          { status: 400 }
        );
      }

      quantities.set(item.variantId, next);
    }

    const variantIds = [...quantities.keys()];

    // 3. Consultar precios y productos directamente en Supabase.
    const { data: products, error: productsError } =
      await supabaseAdmin
        .from("productos")
        .select("id, nombre, color, stock, precio")
        .in("id", variantIds);

    if (productsError) {
      console.error("Error consultando productos:", productsError);
      throw new Error("No se pudieron consultar los productos.");
    }

    if (!products || products.length !== variantIds.length) {
      return NextResponse.json(
        { error: "Uno o más productos ya no están disponibles." },
        { status: 400 }
      );
    }

    const productMap = new Map(
      products.map((product) => [product.id, product])
    );

    const preferenceItems = variantIds.map((variantId) => {
      const product = productMap.get(variantId);
      const quantity = quantities.get(variantId)!;

      if (!product || product.stock < quantity) {
        throw new Error(
          `Stock insuficiente para ${product?.nombre ?? variantId}.`
        );
      }

      const price = Number(product.precio);

      if (!Number.isFinite(price) || price <= 0) {
        throw new Error(`Precio inválido para ${variantId}.`);
      }

      return {
        id: product.id,
        title: `${product.nombre} — ${product.color}`,
        quantity,
        unit_price: price,
        currency_id: "ARS" as const,
      };
    });

    // 4. Calcular el envío desde la configuración del servidor.
    let shippingCost = 0;

    if (deliveryMethod === "shipping") {
      const configuredRate = Number(
        process.env.BSETH_CABA_SHIPPING_PRICE
      );

      if (
        !Number.isFinite(configuredRate) ||
        configuredRate <= 0
      ) {
        throw new Error("La tarifa de envío de CABA no está configurada.");
      }

      const postalCode = Number(customerData.codigoPostal);

      if (
        !Number.isInteger(postalCode) ||
        postalCode < 1000 ||
        postalCode > 1499
      ) {
        return NextResponse.json(
          { error: "Por el momento, solo realizamos envíos dentro de CABA." },
          { status: 400 }
        );
      }

      shippingCost = configuredRate;
    }

    // 5. Preparar las URLs.
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

    if (!baseUrl) {
      throw new Error("Falta configurar NEXT_PUBLIC_BASE_URL.");
    }

    const notificationUrl = process.env.MERCADOPAGO_WEBHOOK_URL;

    if (!notificationUrl) {
      throw new Error("Falta configurar MERCADOPAGO_WEBHOOK_URL.");
    }

    const externalReference = crypto.randomUUID();

    // 6. Crear preferencia de Mercado Pago.
    const preference = new Preference(client);

    const response = await preference.create({
      body: {
        items: preferenceItems,

        ...(shippingCost > 0 && {
          shipments: {
            mode: "not_specified",
            cost: shippingCost,
          },
        }),

        external_reference: externalReference,

        back_urls: {
          success: `${baseUrl}/success`,
          failure: `${baseUrl}/success?result=failure`,
          pending: `${baseUrl}/success?result=pending`,
        },

        notification_url: notificationUrl,

        ...( !baseUrl.includes("localhost") && {
          auto_return: "approved" as const,
        }),

        metadata: {
          external_reference: externalReference,
          cliente_nombre: customerData.nombre.trim(),
          cliente_email: customerData.email.trim(),
          cliente_telefono: customerData.telefono.trim(),
          calle: customerData.calle?.trim() || "",
          ciudad: customerData.ciudad?.trim() || "",
          codigo_postal: customerData.codigoPostal?.trim() || "",
          provincia: customerData.provincia || "C",

          delivery_method: deliveryMethod,
          shipping_zone: deliveryMethod === "shipping" ? "caba" : "",
          shipping_cost: shippingCost,

          productos: JSON.stringify(
            variantIds.map((variantId) => ({
              variantId,
              quantity: quantities.get(variantId),
            }))
          ),
        },
      },
    });

    const checkoutUrl =
      response.init_point || response.sandbox_init_point;

    if (!checkoutUrl) {
      throw new Error(
        "Mercado Pago no devolvió una URL de pago."
      );
    }

    return NextResponse.json({ url: checkoutUrl });
  } catch (error) {
    console.error("Error creando preferencia:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (message.startsWith("Stock insuficiente")) {
      return NextResponse.json(
        { error: message },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "No se pudo generar el link de pago. Revisá los datos e intentá nuevamente." },
      { status: 500 }
    );
  }
}
