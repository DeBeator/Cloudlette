import { proxyAdminRequest } from "@/lib/api/admin-proxy";

export async function GET() {
  return proxyAdminRequest("/api/Category", { method: "GET" });
}

export async function POST(request: Request) {
  const body = await request.json();
  const payload = {
    name: String(body?.name ?? "").trim(),
    description: String(body?.description ?? "").trim(),
  };

  return proxyAdminRequest("/api/Category", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
