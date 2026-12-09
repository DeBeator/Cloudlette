import { NextResponse } from "next/server";
import { proxyAdminRequest } from "@/lib/api/admin-proxy";
import { readJsonBody } from "@/lib/api/backend";
import { validateBoundedText } from "@/lib/validation";

export async function GET() {
  return proxyAdminRequest("/api/Category", { method: "GET" });
}

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  const nameRes = validateBoundedText(body.name, "Category name", 1, 60);
  if (!nameRes.ok) return NextResponse.json({ error: nameRes.error }, { status: 400 });

  const descRes = validateBoundedText(body.description ?? "", "Description", 0, 500);
  if (!descRes.ok) return NextResponse.json({ error: descRes.error }, { status: 400 });

  return proxyAdminRequest(
    "/api/Category",
    {
      method: "POST",
      body: JSON.stringify({ name: nameRes.value, description: descRes.value }),
    },
    request
  );
}
