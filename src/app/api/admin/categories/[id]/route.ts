import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const payload = {
    id,
    name: String(body?.name ?? "").trim(),
    description: String(body?.description ?? "").trim(),
  };

  return proxyAdminRequest(`/api/Category/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAdminRequest(`/api/Category/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
