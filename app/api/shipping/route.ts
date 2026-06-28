import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { destinationZip, cartItems } = await req.json();

    if (!destinationZip) {
      return NextResponse.json({ error: "Falta el código postal" }, { status: 400 });
    }

    let totalWeight = cartItems.reduce((acc: number, item: { quantity: number }) => acc + (0.5 * item.quantity), 0);
    if (totalWeight < 1) totalWeight = 1; 

    const enviaPayload = {
      origin: {
        name: "Bseth Co",
        company: "Bseth",
        email: "hola.bseth@gmail.com", 
        phone: "5491162651748",         
        street: "General Hornos",       
        number: "1120",              
        district: "Buenos Aires",
        city: "Lomas del Mirador",
        state: "B", 
        country: "AR",
        postalCode: "1752"
      },
      destination: {
        name: "Cliente",
        street: "Calle de prueba",
        number: "123",
        city: "Ciudad",
        state: "C", 
        country: "AR",
        postalCode: destinationZip
      },
      packages: [
        {
          content: "Bolsos",
          amount: 1,
          type: "box",
          weight: totalWeight,
          dimensions: {
            length: 30,
            width: 20,
            height: 10
          }
        }
      ],
      shipment: {
        carrier: "andreani",
        type: 1 
      }
    };

    const response = await fetch("https://api-test.envia.com/ship/rate/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.ENVIA_API_TOKEN}`
      },
      body: JSON.stringify(enviaPayload)
    });

    const data = await response.json();

    console.log("=== RESPUESTA DE ENVIA.COM ===");
    console.log(JSON.stringify(data, null, 2));
    console.log("==============================");

    return NextResponse.json(data);

  } catch (error) {
    console.error("Error calculando envío:", error);
    return NextResponse.json({ error: "Error calculando tarifas" }, { status: 500 });
  }
}