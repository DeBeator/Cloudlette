import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const payload = {
    id,
    size: body?.size ? String(body.size).trim() : null,
    color: String(body?.color ?? "").trim(),
    price: Number(body?.price ?? 0),
    stock: Number(body?.stock ?? 0),
    sku: String(body?.sku ?? "").trim(),
  };

  return proxyAdminRequest(`/api/ProductVariant/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAdminRequest(`/api/ProductVariant/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
