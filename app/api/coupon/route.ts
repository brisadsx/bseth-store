import { NextRequest, NextResponse } from "next/server";

const VALID_COUPONS: Record<string, { discountPercentage: number }> = {
  "BSETH10": { discountPercentage: 10 },
  "BSETH15": { discountPercentage: 15 },
  "ENVIOFREE": { discountPercentage: 5 }, 
};

export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json();

    if (!code) {
      return NextResponse.json({ error: "Falta ingresar un código" }, { status: 400 });
    }

    const upperCode = code.trim().toUpperCase();
    const couponData = VALID_COUPONS[upperCode];

    if (couponData) {
      return NextResponse.json({
        valid: true,
        discountPercentage: couponData.discountPercentage,
        message: "Cupón aplicado correctamente"
      });
    } else {
      return NextResponse.json({ 
        valid: false, 
        error: "Cupón inválido o expirado" 
      }, { status: 404 });
    }

  } catch (error) {
    console.error("Error validando cupón:", error);
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 });
  }
}