import { NextResponse } from "next/server";
import { proxyAdminRequest } from "@/lib/api/admin-proxy";
import { readJsonBody } from "@/lib/api/backend";
import {
  validateBoundedText,
  validatePrice,
  validateSku,
  validateStock,
} from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  if (!productId) {
    return NextResponse.json({ error: "productId is required." }, { status: 400 });
  }
  const colorRes = validateBoundedText(body.color, "Color", 1, 50);
  if (!colorRes.ok) return NextResponse.json({ error: colorRes.error }, { status: 400 });

  const priceRes = validatePrice(body.price);
  if (!priceRes.ok) return NextResponse.json({ error: priceRes.error }, { status: 400 });

  let costPrice: number | null = null;
  if (body.costPrice !== undefined && body.costPrice !== null && body.costPrice !== "") {
    const costRes = validatePrice(body.costPrice);
    if (!costRes.ok) return NextResponse.json({ error: costRes.error }, { status: 400 });
    costPrice = costRes.value;
  }

  const stockRes = validateStock(body.stock);
  if (!stockRes.ok) return NextResponse.json({ error: stockRes.error }, { status: 400 });

  const skuRes = validateSku(body.sku);
  if (!skuRes.ok) return NextResponse.json({ error: skuRes.error }, { status: 400 });

  const size =
    typeof body.size === "string" && body.size.trim()
      ? body.size.trim().slice(0, 30)
      : null;

  return proxyAdminRequest(
    "/api/ProductVariant",
    {
      method: "POST",
      body: JSON.stringify({
        productId,
        size,
        color: colorRes.value,
        price: priceRes.value,
        stock: stockRes.value,
        sku: skuRes.value,
        ...(costPrice !== null ? { costPrice } : {}),
      }),
    },
    request
  );
}
