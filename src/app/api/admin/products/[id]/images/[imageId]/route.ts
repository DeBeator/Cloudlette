import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; imageId: string }> }
) {
  const { id, imageId } = await context.params;
  return proxyAdminRequest(
    `/api/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
    { method: "DELETE" },
    request
  );
}
