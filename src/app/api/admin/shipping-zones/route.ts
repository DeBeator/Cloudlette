import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function GET() {
  return proxyAdminRequest("/api/shipping/zones", { method: "GET" });
}

export async function POST(request: Request) {
  const body = await request.json();
  const payload = {
    location: String(body?.location ?? "").trim(),
    shippingFee: Number(body?.shippingFee ?? 0),
    estimatedDeliveryTime: String(body?.estimatedDeliveryTime ?? "").trim(),
  };

  return proxyAdminRequest("/api/shipping/zones", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
