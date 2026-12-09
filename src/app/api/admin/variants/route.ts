import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function POST(request: Request) {
  const body = await request.json();
  const payload = {
    productId: body?.productId,
    size: body?.size ? String(body.size).trim() : null,
    color: String(body?.color ?? "").trim(),
    price: Number(body?.price ?? 0),
    stock: Number(body?.stock ?? 0),
    sku: String(body?.sku ?? "").trim(),
  };

  return proxyAdminRequest("/api/ProductVariant", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
