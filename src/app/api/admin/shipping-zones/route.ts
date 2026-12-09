import { NextResponse } from "next/server";
import { proxyAdminRequest } from "@/lib/api/admin-proxy";
import { readJsonBody } from "@/lib/api/backend";
import { validateBoundedText, validatePrice } from "@/lib/validation";

export async function GET() {
  return proxyAdminRequest("/api/shipping/zones", { method: "GET" });
}

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  const locRes = validateBoundedText(body.location, "Location", 2, 100);
  if (!locRes.ok) return NextResponse.json({ error: locRes.error }, { status: 400 });

  const feeRes = validatePrice(body.shippingFee);
  if (!feeRes.ok) return NextResponse.json({ error: feeRes.error }, { status: 400 });

  const etaRes = validateBoundedText(
    body.estimatedDeliveryTime,
    "Estimated delivery time",
    1,
    100
  );
  if (!etaRes.ok) return NextResponse.json({ error: etaRes.error }, { status: 400 });

  return proxyAdminRequest(
    "/api/shipping/zones",
    {
      method: "POST",
      body: JSON.stringify({
        location: locRes.value,
        shippingFee: feeRes.value,
        estimatedDeliveryTime: etaRes.value,
      }),
    },
    request
  );
}
