import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const payload = {
    id,
    location: String(body?.location ?? "").trim(),
    shippingFee: Number(body?.shippingFee ?? 0),
    estimatedDeliveryTime: String(body?.estimatedDeliveryTime ?? "").trim(),
  };

  return proxyAdminRequest(`/api/shipping/zones/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAdminRequest(`/api/shipping/zones/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
