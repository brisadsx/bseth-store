import { NextRequest, NextResponse } from "next/server";
import { Resend } from 'resend';
import { supabase } from "@/app/utils/supabase";
import { MercadoPagoConfig, Payment } from "mercadopago";

const resend = new Resend(process.env.RESEND_API_KEY);

const client = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN!,
});

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const topic = url.searchParams.get("topic") || url.searchParams.get("type");
    const paymentId = url.searchParams.get("id") || url.searchParams.get("data.id");

    if (topic === "payment" && paymentId) {
      const payment = new Payment(client);
      const paymentInfo = await payment.get({ id: paymentId });

      if (paymentInfo.status === "approved") {
        console.log(`¡Pago ${paymentId} aprobado exitosamente!`);      
        
        const shippingData = paymentInfo.metadata;

       
        if (shippingData && shippingData.productos) {
          try {
            const productosComprados = JSON.parse(shippingData.productos);
            for (const item of productosComprados) {
              const { data: productoActual } = await supabase.from("productos").select("stock").eq("id", item.variantId).single();
              if (productoActual) {
                const nuevoStock = productoActual.stock - item.quantity;
                await supabase.from("productos").update({ stock: nuevoStock }).eq("id", item.variantId);
                console.log(`Stock: Quedan ${nuevoStock} del producto ${item.variantId}`);
              }
            }
          } catch (error) {
            console.error("Error en stock:", error);
          }
        }
     
      
        let pdfUrl = null;
        let trackingNumber = "Pendiente";

        if (shippingData && shippingData.calle) {
          const enviaPayload = {
            origin: { name: "Bseth Store", company: "Bseth", email: "hola.bseth@gmail.com", phone: "5491162651748", street: "General Hornos", number: "1120", district: "Buenos Aires", city: "Lomas del Mirador", state: "B", country: "AR", postalCode: "1752" },
            destination: { name: shippingData.cliente_nombre, email: shippingData.cliente_email, phone: shippingData.cliente_telefono, street: shippingData.calle, number: "S/N", city: shippingData.ciudad, state: shippingData.provincia, country: "AR", postalCode: shippingData.codigo_postal },
            packages: [{ content: "Bolsos y accesorios", amount: 1, type: "box", weight: 1, dimensions: { length: 30, width: 20, height: 10 } }],
            shipment: { carrier: "andreani", service: "ground", type: 1 },
            settings: { printFormat: "PDF", printSize: "STOCK_4X6", comments: "" }
          };

          try {
            const enviaResponse = await fetch("https://api-test.envia.com/ship/generate/", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Authorization": `Bearer ${process.env.ENVIA_API_TOKEN}` },
              body: JSON.stringify(enviaPayload)
            });
            const rawResponse = await enviaResponse.text();
            const enviaData = JSON.parse(rawResponse);
            
            if (enviaData.data && enviaData.data[0] && enviaData.data[0].trackUrl) {
               pdfUrl = enviaData.data[0].trackUrl;
               trackingNumber = enviaData.data[0].trackingNumber;
               console.log(`Etiqueta exitosa: ${pdfUrl}`);
            } else {
               console.log("Andreani falló en la prueba, pero seguimos con los mails.");
            }
          } catch (error) {
            
            console.log("Envia.com no respondió, seguimos con los mails.", error);
          }
        }

  
        try {
          await Promise.all([
       
            resend.emails.send({
              from: 'Bseth Store <onboarding@resend.dev>',
              to: 'hola.bseth@gmail.com',
              subject: `Nueva venta de ${shippingData.cliente_nombre}`,
              html: `
                <div style="font-family: sans-serif; color: #421A1E; padding: 20px;">
                  <h2>¡Nueva venta confirmada!</h2>
                  <p><strong>Dirección:</strong> ${shippingData.calle}, ${shippingData.ciudad} (${shippingData.codigo_postal})</p>
                  <hr style="border: 0; border-top: 1px solid #E6D8CF;" />
                  <h3 style="margin-top: 20px;">Acciones requeridas:</h3>
                  ${pdfUrl 
                    ? `<a href="${pdfUrl}" style="background-color: #421A1E; color: white; padding: 12px 20px; text-decoration: none; display: inline-block; border-radius: 4px;">Imprimir Etiqueta</a>`
                    : `<p style="color: #BD7A50; font-weight: bold;">Andreani test está caído. Hay que generar la etiqueta desde el panel de Envia.com manualmente.</p>`
                  }
                </div>
              `
            }),

  
            resend.emails.send({
              from: 'Bseth Store <onboarding@resend.dev>',
              to: shippingData.cliente_email,
              subject: `¡Gracias por tu compra en Bseth!`,
              html: `
                <div style="font-family: sans-serif; color: #421A1E; max-width: 600px; padding: 30px; background-color: #F6EEE9;">
                  <h1>¡Hola, ${shippingData.cliente_nombre}!</h1>
                  <p>Tu pago fue aprobado con éxito y ya estamos preparando tus bolsos.</p>
                  <div style="background-color: #FFFDFB; padding: 20px; border-radius: 2px;">
                    <h3>Información de seguimiento</h3>
                    <p><strong>Número de guía:</strong> ${trackingNumber}</p>
                    ${pdfUrl 
                      ? `<a href="https://www.andreani.com/#!/informacionEnvio/${trackingNumber}">Seguir envío en Andreani →</a>`
                      : `<p><em>Tu código de seguimiento se activará a la brevedad cuando despachemos el paquete.</em></p>`
                    }
                  </div>
                </div>
              `
            })
          ]);
          console.log("Correos disparados correctamente.");
        } catch (error) {
          console.error("Error enviando mails:", error);
        }
      }
    }
    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    
    console.error("Error general en el Webhook:", error);
    return new NextResponse("Error", { status: 500 });
  }
}